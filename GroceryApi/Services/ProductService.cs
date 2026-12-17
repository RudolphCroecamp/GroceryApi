
using GroceryApi.Data;
using GroceryApi.Entities;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;
using System.Linq.Expressions;

namespace GroceryApi.Services;

/// <summary>
/// Owns grocery product retrieval, relevance ranking and deterministic price calculations.
/// </summary>
public sealed class ProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db) => _db = db;

    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "a", "an", "the", "please", "can", "could", "would", "you", "i", "we",
        "me", "my", "get", "find", "show", "search", "look", "want", "need",
        "for", "to", "of", "in", "at", "on", "and", "or", "is", "are", "do",
        "does", "what", "where", "which", "how", "much", "many", "price",
        "prices", "cost", "costs", "compare", "comparison", "cheapest", "cheap",
        "lowest", "best", "store", "stores", "shop", "shops", "available",
        "product", "products", "near", "me"
    };

    public static string? ExtractSearchTerms(string prompt)
    {
        if (string.IsNullOrWhiteSpace(prompt))
            return null;

        var cleaned = Regex.Replace(
            prompt.ToLowerInvariant(),
            @"[^a-z0-9%\.\- ]",
            " ");

        var words = cleaned
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 1 && !StopWords.Contains(w))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(8)
            .ToArray();

        return words.Length == 0 ? null : string.Join(' ', words);
    }

    public async Task<ProductSearchResult> SearchAsync(
        string search,
        CancellationToken ct = default)
    {
        var terms = (ExtractSearchTerms(search) ?? search.Trim())
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(6)
            .ToArray();

        if (terms.Length == 0)
        {
            return new ProductSearchResult(
                search,
                new List<AiProduct>(),
                new List<StorePriceComparison>());
        }

        // Match products using OR conditions.
        // This allows flexible searches across product names and brands.
        IQueryable<MasterProduct> query = _db.MasterProducts
            .AsNoTracking()
            .Where(p => p.Offers.Any(o => o.Price > 0));

        Expression<Func<MasterProduct, bool>> predicate = p => false;

        foreach (var term in terms)
        {
            var pattern = $"%{term}%";

            Expression<Func<MasterProduct, bool>> termPredicate = p =>
                EF.Functions.ILike(p.Name, pattern) ||
                (p.Brand != null && EF.Functions.ILike(p.Brand, pattern));

            predicate = Or(predicate, termPredicate);
        }

        query = query.Where(predicate);

        // Retrieve product data, including the existing image URL.
        var candidates = await query
            .Select(p => new AiProduct
            {
                Id = p.Id,
                Name = p.Name,
                Brand = p.Brand,
                Category = p.Category,
                UnitQuantity = p.UnitQuantity,
                UnitType = p.UnitType,
                ImageUrl = p.ImageUrl,

                Offers = p.Offers
                    .Where(o => o.Price > 0)
                    .OrderBy(o => o.Price)
                    .Select(o => new AiOffer
                    {
                        Store = o.StoreName,
                        Price = o.Price,
                        OriginalPrice = o.OriginalPrice,
                        InStock = o.InStock,
                        LastScrapedAt = o.LastScrapedAt,
                        SourceUrl = o.SourceUrl
                    })
                    .ToList()
            })
            .Take(250)
            .ToListAsync(ct);

        var searchLower = search.ToLowerInvariant();

        // No milk-specific filtering.
        // All matching products are ranked using the normal relevance score.
        var ranked = candidates
            .Select(p => new
            {
                Product = p,
                Score = Score(p, terms, searchLower)
            })
            .Where(x => x.Score > 0)
            .OrderByDescending(x => x.Score)
            .ThenBy(x => x.Product.Offers
                .Where(o => o.InStock)
                .Select(o => o.Price)
                .DefaultIfEmpty(decimal.MaxValue)
                .Min())
            .Take(15)
            .Select(x => x.Product)
            .ToList();

        // Keep the best in-stock offer per retailer.
        // If no in-stock offer exists, keep the latest unavailable offer.
        foreach (var product in ranked)
        {
            product.Offers = product.Offers
                .GroupBy(o => o.Store.Trim(), StringComparer.OrdinalIgnoreCase)
                .Select(g =>
                    g.Where(o => o.InStock)
                        .OrderBy(o => o.Price)
                        .FirstOrDefault()
                    ?? g.OrderByDescending(o => o.LastScrapedAt).First())
                .OrderBy(o => o.Price)
                .ToList();

            foreach (var offer in product.Offers)
            {
                offer.PricePer100 = CalculatePricePer100(
                    product,
                    offer.Price);
            }

            product.PricePer100 = product.Offers
                .Where(o => o.InStock)
                .Select(o => o.PricePer100)
                .FirstOrDefault(v => v.HasValue);
        }

        var comparisons = ranked
            .SelectMany(p => p.Offers
                .Where(o => o.InStock && o.Price > 0)
                .Select(o => new StorePriceComparison
                {
                    ProductId = p.Id,
                    ProductName = p.Name,
                    Store = o.Store,
                    Price = o.Price,
                    UnitQuantity = p.UnitQuantity,
                    UnitType = p.UnitType,
                    PricePer100 = CalculatePricePer100(p, o.Price),
                    LastScrapedAt = o.LastScrapedAt
                }))
            .GroupBy(x => $"{x.ProductId}|{x.Store.ToLowerInvariant()}")
            .Select(g => g.OrderBy(x => x.Price).First())
            .OrderBy(x => x.ProductName)
            .ThenBy(x => x.Price)
            .ToList();

        return new ProductSearchResult(search, ranked, comparisons);
    }

    private static Expression<Func<T, bool>> Or<T>(
        Expression<Func<T, bool>> left,
        Expression<Func<T, bool>> right)
    {
        var parameter = Expression.Parameter(typeof(T), "p");

        var leftBody = new ReplaceParameter(
            left.Parameters[0],
            parameter).Visit(left.Body)!;

        var rightBody = new ReplaceParameter(
            right.Parameters[0],
            parameter).Visit(right.Body)!;

        return Expression.Lambda<Func<T, bool>>(
            Expression.OrElse(leftBody, rightBody),
            parameter);
    }

    private sealed class ReplaceParameter(
        ParameterExpression source,
        ParameterExpression target) : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node)
        {
            return node == source
                ? target
                : base.VisitParameter(node);
        }
    }

    private static int Score(
        AiProduct product,
        string[] terms,
        string fullSearch)
    {
        var name = product.Name.ToLowerInvariant();
        var brand = product.Brand?.ToLowerInvariant() ?? "";

        var score = 0;

        if (name.Contains(fullSearch))
            score += 20;

        foreach (var term in terms)
        {
            if (name.Contains(term, StringComparison.OrdinalIgnoreCase))
            {
                score += 5;
            }
            else if (brand.Contains(term, StringComparison.OrdinalIgnoreCase))
            {
                score += 3;
            }
        }

        return score;
    }

    private static decimal? CalculatePricePer100(
        AiProduct product,
        decimal price)
    {
        if (!product.UnitQuantity.HasValue ||
            product.UnitQuantity.Value <= 0)
        {
            return null;
        }

        var unit = product.UnitType?.Trim().ToLowerInvariant();

        if (unit is "ml" or "millilitre" or "milliliter"
            or "millilitres" or "milliliters")
        {
            return Math.Round(
                price / product.UnitQuantity.Value * 100m,
                2);
        }

        if (unit is "g" or "gram" or "grams")
        {
            return Math.Round(
                price / product.UnitQuantity.Value * 100m,
                2);
        }

        return null;
    }
}

public sealed class ProductSearchResult(
    string search,
    List<AiProduct> products,
    List<StorePriceComparison> comparisons)
{
    public string Search { get; } = search;

    public List<AiProduct> Products { get; } = products;

    public List<StorePriceComparison> PriceComparisons { get; } = comparisons;
}

public sealed class AiProduct
{
    public Guid Id { get; set; }

    public string Name { get; set; } = "";

    public string? Brand { get; set; }

    public string? Category { get; set; }

    public decimal? UnitQuantity { get; set; }

    public string? UnitType { get; set; }

    public decimal? PricePer100 { get; set; }

    public string? ImageUrl { get; set; }

    public List<AiOffer> Offers { get; set; } = new();
}

public sealed class AiOffer
{
    public string Store { get; set; } = "";

    public decimal Price { get; set; }

    public decimal? PricePer100 { get; set; }

    public decimal? OriginalPrice { get; set; }

    public bool InStock { get; set; }

    public DateTime LastScrapedAt { get; set; }

    public string? SourceUrl { get; set; }
}

public sealed class StorePriceComparison
{
    public Guid ProductId { get; set; }

    public string ProductName { get; set; } = "";

    public string Store { get; set; } = "";

    public decimal Price { get; set; }

    public decimal? UnitQuantity { get; set; }

    public string? UnitType { get; set; }

    public decimal? PricePer100 { get; set; }

    public DateTime LastScrapedAt { get; set; }
}

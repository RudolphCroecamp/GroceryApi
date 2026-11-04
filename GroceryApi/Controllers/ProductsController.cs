using GroceryApi.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ProductsController(AppDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Gets a paginated list of Master Products matching search & filter criteria.
    /// Route: GET /api/products
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetProducts(
    [FromQuery] string? query,
    [FromQuery] string? category,
    [FromQuery] string? subCategory,
    [FromQuery] string? brand,
    [FromQuery] string? source,
    [FromQuery] decimal? minPrice,
    [FromQuery] decimal? maxPrice,
    [FromQuery] bool? onSale,
    [FromQuery] string? sortBy = "price_asc",
    [FromQuery] int pageNumber = 1,
    [FromQuery] int pageSize = 12)
    {
        var dbQuery = _context.MasterProducts
            .Include(mp => mp.Offers)
            .Where(mp => mp.Offers.Any())
            .AsNoTracking();

        // Text Search
        if (!string.IsNullOrWhiteSpace(query))
        {
            var terms = query.Trim().ToLower().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            foreach (var term in terms)
            {
                dbQuery = dbQuery.Where(mp =>
                    EF.Functions.ILike(mp.Name, $"%{term}%") ||
                    (mp.Brand != null && EF.Functions.ILike(mp.Brand, $"%{term}%"))
                );
            }
        }

        // Category & SubCategory Filters
        if (!string.IsNullOrWhiteSpace(category))
        {
            dbQuery = dbQuery.Where(mp => mp.Category != null && mp.Category.ToLower() == category.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(subCategory))
        {
            dbQuery = dbQuery.Where(mp => mp.SubCategory != null && mp.SubCategory.ToLower() == subCategory.ToLower());
        }

        // Brand Filter
        if (!string.IsNullOrWhiteSpace(brand))
        {
            dbQuery = dbQuery.Where(mp => mp.Brand != null && mp.Brand.ToLower() == brand.ToLower());
        }

        // Retailer Filter
        if (!string.IsNullOrWhiteSpace(source))
        {
            dbQuery = dbQuery.Where(mp => mp.Offers.Any(o => o.StoreName.ToLower() == source.ToLower()));
        }

        // Price Range Filters
        if (minPrice.HasValue)
        {
            dbQuery = dbQuery.Where(mp => mp.Offers.Any(o => o.Price >= minPrice.Value));
        }

        if (maxPrice.HasValue)
        {
            dbQuery = dbQuery.Where(mp => mp.Offers.Any(o => o.Price <= maxPrice.Value));
        }

        // On Sale Filter
        if (onSale.HasValue && onSale.Value)
        {
            dbQuery = dbQuery.Where(mp => mp.Offers.Any(o => o.OriginalPrice.HasValue && o.OriginalPrice > o.Price));
        }

        // Sorting
        dbQuery = sortBy?.ToLower() switch
        {
            "price_desc" => dbQuery.OrderByDescending(mp => mp.Offers.Min(o => o.Price)),
            "name_asc" => dbQuery.OrderBy(mp => mp.Name),
            "name_desc" => dbQuery.OrderByDescending(mp => mp.Name),
            _ => dbQuery.OrderBy(mp => mp.Offers.Min(o => o.Price))
        };

        var totalRecords = await dbQuery.CountAsync();
        var totalPages = (int)Math.Ceiling(totalRecords / (double)pageSize);

        var items = await dbQuery
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(mp => new MasterProductDto
            {
                Id = mp.Id,
                Name = mp.Name,
                Brand = mp.Brand,
                Category = mp.Category,
                SubCategory = mp.SubCategory,
                UnitQuantity = mp.UnitQuantity,
                UnitType = mp.UnitType,
                ImageUrl = mp.ImageUrl,
                Offers = mp.Offers.Select(o => new RetailerOfferDto
                {
                    Id = o.Id,
                    StoreName = o.StoreName.ToLower(),
                    Price = o.Price,
                    OriginalPrice = o.OriginalPrice,
                    InStock = o.InStock,
                    SourceUrl = o.SourceUrl
                }).ToList()
            })
            .ToListAsync();

        return Ok(new { items, totalPages, totalRecords, pageNumber, pageSize });
    }


    /// <summary>
    /// Returns available categories and subcategories for UI filter navigation.
    /// Route: GET /api/categories
    /// </summary>
    [HttpGet("/api/categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _context.MasterProducts
            .Where(mp => !string.IsNullOrEmpty(mp.Category))
            .GroupBy(mp => mp.Category)
            .Select(g => new
            {
                Category = g.Key,
                ProductCount = g.Count(),
                SubCategories = g.Where(x => !string.IsNullOrEmpty(x.SubCategory))
                                 .Select(x => x.SubCategory)
                                 .Distinct()
                                 .OrderBy(s => s)
                                 .ToList()
            })
            .OrderBy(c => c.Category)
            .ToListAsync();

        return Ok(categories);
    }

    /// <summary>
    /// Returns available brands and their product counts for UI filter dropdowns.
    /// Route: GET /api/brands
    /// </summary>
    [HttpGet("/api/brands")]
    public async Task<IActionResult> GetBrands()
    {
        var brands = await _context.MasterProducts
            .Where(mp => !string.IsNullOrEmpty(mp.Brand))
            .GroupBy(mp => mp.Brand)
            .Select(g => new
            {
                Brand = g.Key,
                ProductCount = g.Count()
            })
            .OrderByDescending(b => b.ProductCount)
            .ThenBy(b => b.Brand)
            .ToListAsync();

        return Ok(brands);
    }


    /// <summary>
    /// Gets a single Master Product by its ID along with all associated retailer offers.
    /// Route: GET /api/products/{id}
    /// </summary>
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetProductById(Guid id)
    {
        var masterProduct = await _context.MasterProducts
            .Include(mp => mp.Offers)
            .AsNoTracking()
            .FirstOrDefaultAsync(mp => mp.Id == id);

        if (masterProduct == null)
        {
            return NotFound(new { message = "Master Product not found." });
        }

        var dto = new MasterProductDto
        {
            Id = masterProduct.Id,
            Name = masterProduct.Name,
            Brand = masterProduct.Brand,
            UnitQuantity = masterProduct.UnitQuantity,
            UnitType = masterProduct.UnitType,
            ImageUrl = masterProduct.ImageUrl,
            Offers = masterProduct.Offers.Select(o => new RetailerOfferDto
            {
                Id = o.Id,
                StoreName = o.StoreName.ToLower(),
                StoreItemId = o.StoreItemId,
                Price = o.Price,
                OriginalPrice = o.OriginalPrice,
                InStock = o.InStock,
                SourceUrl = o.SourceUrl
            }).ToList()
        };

        return Ok(dto);
    }
}

// --- DTO Definitions ---

public class MasterProductDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Brand { get; set; }
    public decimal? UnitQuantity { get; set; }
    public string? UnitType { get; set; }
    public string? Category { get; set; }
    public string? SubCategory { get; set; }
    public string? ImageUrl { get; set; }
    public List<RetailerOfferDto> Offers { get; set; } = new();
}

public class RetailerOfferDto
{
    public Guid Id { get; set; }
    public string StoreName { get; set; } = string.Empty;
    public string StoreItemId { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public bool InStock { get; set; }
    public string? SourceUrl { get; set; }
}
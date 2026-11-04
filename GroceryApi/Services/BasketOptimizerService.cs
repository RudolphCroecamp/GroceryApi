using GroceryApi.Data;
using GroceryApi.DTOs;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Services;

public interface IBasketOptimizerService
{
    Task<MultiStoreOptimizationResult> OptimizeUserBasketAsync(Guid userId, decimal deliveryFeePerStore = 35.00m);
}

public class BasketOptimizerService : IBasketOptimizerService
{
    private readonly AppDbContext _context;
    private readonly string[] _allStores = new[] { "takealot", "checkers", "picknpay", "woolworths", "shoprite" };

    public BasketOptimizerService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<MultiStoreOptimizationResult> OptimizeUserBasketAsync(Guid userId, decimal deliveryFeePerStore = 35.00m)
    {
        // 1. Fetch Cart Items WITH their Attached Retailer Offers
        var cartItems = await _context.UserCartItems
            .Include(c => c.MasterProduct)
                .ThenInclude(mp => mp.Offers)
            .Where(c => c.UserId == userId)
            .AsNoTracking()
            .ToListAsync();

        if (!cartItems.Any())
        {
            return new MultiStoreOptimizationResult(new(), 0, 0, 0, 0, new SingleStoreOption("None", 0, 0, 0, new()));
        }

        var combinations = GenerateStoreCombinations(_allStores);
        MultiStoreOptimizationResult bestResult = null!;
        decimal lowestTotalCost = decimal.MaxValue;
        SingleStoreOption bestSingleStore = null!;

        // 2. Test all 15 store combinations
        foreach (var combo in combinations)
        {
            bool canFulfillAll = true;
            decimal comboSubtotal = 0;
            int missingCount = 0;
            var missingItemNames = new List<string>();

            var comboStoreBuckets = new Dictionary<string, List<StoreBasketItem>>();
            foreach (var s in combo) comboStoreBuckets[s] = new();

            foreach (var cartItem in cartItems)
            {
                var mp = cartItem.MasterProduct;

                // Find offers for this specific Master Product inside the currently tested store combination
                var availableOffers = mp.Offers
                    .Where(o => combo.Contains(o.StoreName.ToLower()) && o.InStock)
                    .OrderBy(o => o.Price)
                    .ToList();

                if (!availableOffers.Any())
                {
                    canFulfillAll = false;
                    missingCount++;
                    missingItemNames.Add(mp.Name);
                    // Fallback to average price for missing single-store analysis
                    comboSubtotal += mp.Offers.Any() ? mp.Offers.Average(o => o.Price) : 0;
                    continue;
                }

                // Best option is simply the absolute cheapest price from the valid store(s)
                var bestOffer = availableOffers.First();
                comboSubtotal += bestOffer.Price;

                if (canFulfillAll)
                {
                    decimal? unitPrice = (mp.UnitQuantity > 0) ? bestOffer.Price / mp.UnitQuantity : null;
                    bool onSale = bestOffer.OriginalPrice > bestOffer.Price;

                    comboStoreBuckets[bestOffer.StoreName.ToLower()].Add(new StoreBasketItem(
                        bestOffer.StoreItemId, mp.Name, mp.Brand, bestOffer.Price,
                        mp.UnitQuantity, mp.UnitType, 1, unitPrice, onSale, bestOffer.OriginalPrice
                    ));
                }
            }

            // Record Single Store baseline
            if (combo.Count == 1)
            {
                var singleOpt = new SingleStoreOption(
                    combo[0].ToUpper(), comboSubtotal + deliveryFeePerStore, cartItems.Count - missingCount, missingCount, missingItemNames
                );

                if (bestSingleStore == null || singleOpt.ItemsAvailableCount > bestSingleStore.ItemsAvailableCount ||
                   (singleOpt.ItemsAvailableCount == bestSingleStore.ItemsAvailableCount && singleOpt.TotalCost < bestSingleStore.TotalCost))
                {
                    bestSingleStore = singleOpt;
                }
            }

            if (!canFulfillAll) continue;

            decimal comboTotalCost = comboSubtotal + (combo.Count * deliveryFeePerStore);

            if (comboTotalCost < lowestTotalCost)
            {
                lowestTotalCost = comboTotalCost;
                var storeSplits = new List<StoreBasketRecommendation>();
                foreach (var kvp in comboStoreBuckets.Where(b => b.Value.Any()))
                {
                    var stSubtotal = kvp.Value.Sum(i => i.Price);
                    storeSplits.Add(new StoreBasketRecommendation(
                        kvp.Key.ToUpper(), kvp.Value, stSubtotal, deliveryFeePerStore, stSubtotal + deliveryFeePerStore
                    ));
                }
                bestResult = new MultiStoreOptimizationResult(storeSplits, comboTotalCost, 0, 0, cartItems.Count, null!);
            }
        }

        decimal baseline = bestSingleStore?.TotalCost ?? 0;
        if (bestResult != null && bestResult.OptimizedTotalCost >= baseline && bestSingleStore?.ItemsMissingCount == 0)
        {
            bestResult = bestResult with { OptimizedTotalCost = baseline };
        }

        return bestResult! with
        {
            BaselineSingleStoreCost = baseline,
            TotalSavings = Math.Max(0, baseline - (bestResult?.OptimizedTotalCost ?? 0)),
            BestSingleStore = bestSingleStore!
        };
    }

    private static List<List<string>> GenerateStoreCombinations(string[] stores)
    {
        var combinations = new List<List<string>>();
        int count = 1 << stores.Length;
        for (int i = 1; i < count; i++)
        {
            var combo = new List<string>();
            for (int j = 0; j < stores.Length; j++)
            {
                if ((i & (1 << j)) != 0) combo.Add(stores[j]);
            }
            combinations.Add(combo);
        }
        return combinations;
    }
}
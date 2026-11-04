using System.Security.Claims;
using GroceryApi.Data;
using GroceryApi.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Controllers;

[ApiController]
[Route("api/basket")]
[Authorize]
public class BasketOptimizerController : ControllerBase
{
    private readonly AppDbContext _context;

    public BasketOptimizerController(AppDbContext context)
    {
        _context = context;
    }

    private Guid GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.Parse(claim!);
    }

    /// <summary>
    /// Calculates the optimal multi-store basket split and single-store fallback options.
    /// Route: GET /api/basket/optimize?deliveryFee=35.00
    /// </summary>
    [HttpGet("optimize")]
    public async Task<IActionResult> GetBasketOptimization(
    [FromQuery] decimal deliveryFee = 35.00m,
    [FromQuery] bool isPickup = false)
    {
        var userId = GetUserId();

        // Override delivery fee to R0.00 if in-store pickup is selected
        decimal effectiveDeliveryFee = isPickup ? 0.00m : deliveryFee;

        // 1. Fetch user cart items with Master Products and Retailer Offers
        var userCartItems = await _context.UserCartItems
            .Include(c => c.MasterProduct)
                .ThenInclude(mp => mp.Offers)
            .Where(c => c.UserId == userId)
            .AsNoTracking()
            .ToListAsync();

        if (!userCartItems.Any())
        {
            return Ok(new BasketOptimizationResultDto(0, 0, 0, 0, new List<StoreSplitDto>(), null));
        }

        // 2. Multi-Store Optimization: Group by absolute cheapest available offer per item
        var storeSplitsDict = new Dictionary<string, List<SingleStoreItemDto>>();

        foreach (var item in userCartItems)
        {
            var mp = item.MasterProduct;
            if (mp == null) continue;

            var cheapestOffer = mp.Offers
                .Where(o => o.InStock)
                .OrderBy(o => o.Price)
                .FirstOrDefault();

            if (cheapestOffer == null) continue;

            var storeName = cheapestOffer.StoreName.ToUpper();
            if (!storeSplitsDict.ContainsKey(storeName))
            {
                storeSplitsDict[storeName] = new List<SingleStoreItemDto>();
            }

            storeSplitsDict[storeName].Add(new SingleStoreItemDto(
                mp.Name,
                mp.Brand,
                cheapestOffer.Price,
                cheapestOffer.OriginalPrice.HasValue && cheapestOffer.OriginalPrice > cheapestOffer.Price
            ));
        }

        var storeSplits = storeSplitsDict.Select(kvp =>
        {
            var subtotal = kvp.Value.Sum(i => i.Price);
            return new StoreSplitDto(
                kvp.Key,
                subtotal,
                effectiveDeliveryFee,
                subtotal + effectiveDeliveryFee,
                kvp.Value
            );
        }).ToList();

        decimal optimizedTotal = storeSplits.Sum(s => s.Total);

        // 3. Single-Store Fallback: Find stores that carry ALL items in cart
        var availableStores = new[] { "CHECKERS", "TAKEALOT", "PICKNPAY", "WOOLWORTHS", "SHOPRITE" };
        var singleStoreOptions = new List<BestSingleStoreDto>();

        foreach (var store in availableStores)
        {
            var storeItems = new List<SingleStoreItemDto>();
            decimal subtotal = 0;
            bool hasAllItems = true;

            foreach (var cartItem in userCartItems)
            {
                var mp = cartItem.MasterProduct;
                if (mp == null) continue;

                var offer = mp.Offers.FirstOrDefault(o =>
                    o.StoreName.Equals(store, StringComparison.OrdinalIgnoreCase) && o.InStock);

                if (offer != null)
                {
                    subtotal += offer.Price;
                    storeItems.Add(new SingleStoreItemDto(
                        mp.Name,
                        mp.Brand,
                        offer.Price,
                        offer.OriginalPrice.HasValue && offer.OriginalPrice > offer.Price
                    ));
                }
                else
                {
                    hasAllItems = false;
                    break;
                }
            }

            if (hasAllItems && storeItems.Any())
            {
                singleStoreOptions.Add(new BestSingleStoreDto(
                    store,
                    subtotal,
                    effectiveDeliveryFee,
                    subtotal + effectiveDeliveryFee,
                    storeItems
                ));
            }
        }

        var bestSingleStore = singleStoreOptions.OrderBy(s => s.TotalCost).FirstOrDefault();
        decimal baselineSingleStoreCost = bestSingleStore?.TotalCost ?? 0;
        decimal totalSavings = Math.Max(0, baselineSingleStoreCost - optimizedTotal);

        return Ok(new BasketOptimizationResultDto(
            userCartItems.Count,
            optimizedTotal,
            baselineSingleStoreCost,
            totalSavings,
            storeSplits,
            bestSingleStore
        ));
    }


    // --- Record DTO Definitions ---

    public record BasketOptimizationResultDto(
        int TotalItemsCount,
        decimal OptimizedTotalCost,
        decimal BaselineSingleStoreCost,
        decimal TotalSavings,
        List<StoreSplitDto> StoreSplits,
        BestSingleStoreDto? BestSingleStore
    );

    public record StoreSplitDto(
        string StoreName,
        decimal Subtotal,
        decimal EstimatedDeliveryFee,
        decimal Total,
        List<SingleStoreItemDto> ItemsToBuy
    );

    public record BestSingleStoreDto(
        string StoreName,
        decimal Subtotal,
        decimal EstimatedDeliveryFee,
        decimal TotalCost,
        List<SingleStoreItemDto> Items
    );

    public record SingleStoreItemDto(
        string Name,
        string? Brand,
        decimal Price,
        bool OnSale
    );

}

    
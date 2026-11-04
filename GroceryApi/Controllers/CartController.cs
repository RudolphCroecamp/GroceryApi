using System.Security.Claims;
using GroceryApi.Data;
using GroceryApi.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Requires JWT Authentication
public class CartController : ControllerBase
{
    private readonly AppDbContext _context;

    public CartController(AppDbContext context)
    {
        _context = context;
    }

    private Guid GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.Parse(claim!);
    }

    /// <summary>
    /// Gets the user's smart cart, instantly retrieving the cheapest attached retailer offers.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetSmartCart()
    {
        var userId = GetUserId();

        // 1. Fetch Cart Items with the unified Master Product and its Retailer Offers
        var cartItems = await _context.UserCartItems
            .Include(c => c.MasterProduct)
                .ThenInclude(mp => mp.Offers)
            .Where(c => c.UserId == userId)
            .AsNoTracking()
            .ToListAsync();

        var comparisonList = new List<CartItemComparisonDto>();
        decimal optimizedTotal = 0;
        int onSpecialCount = 0;

        foreach (var item in cartItems)
        {
            var mp = item.MasterProduct;
            if (mp == null) continue;

            // Only look at in-stock offers
            var validOffers = mp.Offers.Where(o => o.InStock).ToList();

            if (!validOffers.Any())
            {
                // Item is completely out of stock across all stores
                comparisonList.Add(new CartItemComparisonDto(
                    item.Id, mp.Id, mp.Name, mp.Brand, mp.ImageUrl, 0, "Unavailable",
                    new List<RetailerPriceOptionDto>()
                ));
                continue;
            }

            // 2. Instantly find the absolute cheapest offer
            var cheapestOffer = validOffers.OrderBy(o => o.Price).First();
            optimizedTotal += cheapestOffer.Price;

            if (validOffers.Any(o => o.OriginalPrice > o.Price))
            {
                onSpecialCount++;
            }

            // Map all available store options for this product
            var options = validOffers.Select(o => new RetailerPriceOptionDto(
                o.StoreName,
                o.StoreItemId,
                o.Price,
                o.OriginalPrice > o.Price
            )).ToList();

            comparisonList.Add(new CartItemComparisonDto(
                item.Id, // cartItemId
                mp.Id,   // masterProductId
                mp.Name,
                mp.Brand,
                mp.ImageUrl,
                cheapestOffer.Price,
                cheapestOffer.StoreName,
                options
            ));
        }

        // Return the summary DTO matching what the React frontend expects
        var summary = new SmartCartSummaryDto(
            comparisonList,
            optimizedTotal,
            onSpecialCount
        );

        return Ok(summary);
    }

    /// <summary>
    /// Adds a product to the user's price watchlist / smart cart.
    /// </summary>
    [HttpPost("add")]
    public async Task<IActionResult> AddToCart([FromBody] AddToCartDto request)
    {
        var userId = GetUserId();

        // Prevent duplicates mapping to the same Master Product
        var exists = await _context.UserCartItems
            .AnyAsync(c => c.UserId == userId && c.MasterProductId == request.MasterProductId);

        if (exists) return BadRequest(new { message = "Item already in watchlist." });

        var cartItem = new UserCartItem
        {
            UserId = userId,
            MasterProductId = request.MasterProductId
        };

        _context.UserCartItems.Add(cartItem);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Added to Watchlist Cart!", cartItemId = cartItem.Id });
    }

    /// <summary>
    /// Force-refreshes cart comparison calculations.
    /// </summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> RefreshCartPrices()
    {
        return await GetSmartCart();
    }

    /// <summary>
    /// Removes an item from the smart cart.
    /// </summary>
    [HttpDelete("{cartItemId}")]
    public async Task<IActionResult> RemoveFromCart(Guid cartItemId)
    {
        var userId = GetUserId();

        // Changed c.CartItemId to c.Id to match standard EF Core entity definitions
        var item = await _context.UserCartItems
            .FirstOrDefaultAsync(c => c.Id == cartItemId && c.UserId == userId);

        if (item == null) return NotFound();

        _context.UserCartItems.Remove(item);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Item removed from cart." });
    }
}

// --- DTO Definitions for the new architecture ---

public record AddToCartDto(Guid MasterProductId);

public record SmartCartSummaryDto(
    List<CartItemComparisonDto> Items,
    decimal OptimizedTotal,
    int OnSpecialCount
);

public record CartItemComparisonDto(
    Guid CartItemId,
    Guid MasterProductId,
    string Name,
    string? Brand,
    string? ImageUrl,
    decimal CheapestPrice,
    string CheapestStore,
    List<RetailerPriceOptionDto> StoreOptions
);

public record RetailerPriceOptionDto(
    string StoreName,
    string StoreItemId,
    decimal Price,
    bool OnSale
);
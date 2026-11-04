namespace GroceryApi.DTOs;

public record AddToCartDto(string Source, string SourceItemId, decimal? TargetPrice = null);

public record CartItemComparisonDto(
    Guid CartItemId,
    string TrackedSource,
    string TrackedSourceItemId,
    string Name,
    string? Brand,
    string? ImageUrl,
    decimal CurrentPrice,
    bool OnSale,
    decimal? OriginalPrice,
    // Optimal Retailer Match
    string CheapestSource,
    decimal CheapestPrice,
    decimal PotentialSavings,
    List<RetailerPriceOptionDto> AllRetailerOptions
);

public record RetailerPriceOptionDto(
    string Source,
    string SourceItemId,
    decimal Price,
    bool OnSale,
    string? ProductUrl
);

public record SmartCartSummaryDto(
    List<CartItemComparisonDto> Items,
    decimal TotalBasketCostCurrentStores,
    decimal TotalOptimizedBasketCost,
    decimal TotalBasketSavings,
    int ItemsOnSpecialCount
);
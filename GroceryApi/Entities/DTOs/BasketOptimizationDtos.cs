namespace GroceryApi.DTOs;

public record StoreBasketRecommendation(
    string StoreName,
    List<StoreBasketItem> ItemsToBuy,
    decimal Subtotal,
    decimal EstimatedDeliveryFee,
    decimal Total
);

public record StoreBasketItem(
    string ProductSourceItemId,
    string Name,
    string? Brand,
    decimal Price,
    decimal? UnitQuantity,
    string? UnitType,
    int PackCount,
    decimal? PricePerBaseUnit,
    bool OnSale,
    decimal? OriginalPrice
);

public record MultiStoreOptimizationResult(
    List<StoreBasketRecommendation> StoreSplits,
    decimal OptimizedTotalCost,
    decimal BaselineSingleStoreCost,
    decimal TotalSavings,
    int TotalItemsCount,
    SingleStoreOption BestSingleStore
);

public record SingleStoreOption(
    string StoreName,
    decimal TotalCost,
    int ItemsAvailableCount,
    int ItemsMissingCount,
    List<string> MissingItemNames
);
namespace GroceryApi.DTOs;

public record ProductDto(
    string RecordId,
    string Source,
    string SourceItemId,
    string Name,
    string? Brand,
    string? Description,
    string? Category,
    decimal Price,
    string Currency,
    decimal? OriginalPrice,
    bool? OnSale,
    decimal? DiscountPercentage,
    bool? InStock,
    string? StockStatus,
    decimal? Rating,
    int? ReviewCount,
    string? ProductUrl,
    List<string> ImageUrls
);

public record PagedResult<T>(
    List<T> Items,
    int PageNumber,
    int PageSize,
    int TotalRecords,
    int TotalPages
);

public record ProductFilterParams(
    string? Query = null,
    string? Source = null,
    string? Category = null,
    bool? OnSale = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    int PageNumber = 1,
    int PageSize = 20
);
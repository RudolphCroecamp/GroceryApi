namespace GroceryApi.Entities;

public class RetailerOffer
{
    public Guid Id { get; set; }
    public Guid MasterProductId { get; set; }

    public string StoreName { get; set; } = string.Empty;   // e.g. "checkers"
    public string StoreItemId { get; set; } = string.Empty; // Retailer's native ID
    public string RawStoreTitle { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public bool InStock { get; set; } = true;
    public string? SourceUrl { get; set; }
    public DateTime LastScrapedAt { get; set; } = DateTime.UtcNow;

    public MasterProduct MasterProduct { get; set; } = null!;
}
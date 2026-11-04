using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace GroceryApi.Entities;

[Table("products")]
public class Product
{
    [Required]
    [Column("record_id")]
    public string RecordId { get; set; } = string.Empty;

    [Required]
    [Column("source")]
    public string Source { get; set; } = string.Empty;

    [Required]
    [Column("source_item_id")]
    public string SourceItemId { get; set; } = string.Empty;

    [Required]
    [Column("name")]
    public string Name { get; set; } = string.Empty;

    [Column("brand")]
    public string? Brand { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("category")]
    public string? Category { get; set; }

    [Column("price")]
    public decimal Price { get; set; }

    [Column("currency")]
    public string Currency { get; set; } = "ZAR";

    [Column("original_price")]
    public decimal? OriginalPrice { get; set; }

    [Column("on_sale")]
    public bool? OnSale { get; set; }

    [Column("sale_status_source")]
    public bool? SaleStatusSource { get; set; }

    [Column("discount_percentage")]
    public decimal? DiscountPercentage { get; set; }

    [Column("in_stock")]
    public bool? InStock { get; set; }

    [Column("stock_status")]
    public string? StockStatus { get; set; }

    [Column("rating")]
    public decimal? Rating { get; set; }

    [Column("review_count")]
    public int? ReviewCount { get; set; }

    [Column("product_url")]
    public string? ProductUrl { get; set; }

    [Column("image_urls", TypeName = "jsonb")]
    public List<string> ImageUrls { get; set; } = new();

    [Column("attributes", TypeName = "jsonb")]
    public JsonElement Attributes { get; set; }

    [Column("store_ids", TypeName = "jsonb")]
    public List<string> StoreIds { get; set; } = new();

    [Column("delivery_info", TypeName = "jsonb")]
    public JsonElement? DeliveryInfo { get; set; }

    [Column("raw_data", TypeName = "jsonb")]
    public JsonElement RawData { get; set; }

    [Column("source_file")]
    public string? SourceFile { get; set; }

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [Column("unit_quantity")]
    public decimal? UnitQuantity { get; set; }

    [Column("unit_type")]
    public string? UnitType { get; set; }

    [Column("pack_count")]
    public int PackCount { get; set; } = 1;

    [Column("price_per_base_unit")]
    public decimal? PricePerBaseUnit { get; set; }
}
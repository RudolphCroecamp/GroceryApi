namespace GroceryApi.Entities;

public class MasterProduct
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Brand { get; set; }
    public decimal? UnitQuantity { get; set; }
    public string? UnitType { get; set; }
    public string? Category { get; set; }
    public string? SubCategory { get; set; }
    public string? ImageUrl { get; set; }

    public ICollection<RetailerOffer> Offers { get; set; } = new List<RetailerOffer>();
    public ICollection<UserCartItem> CartItems { get; set; } = new List<UserCartItem>();
}
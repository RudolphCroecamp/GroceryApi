namespace GroceryApi.Entities;

public class UserCartItem
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }

    public Guid MasterProductId { get; set; } // Direct link to Master Product

    public DateTime AddedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public MasterProduct MasterProduct { get; set; } = null!;
}
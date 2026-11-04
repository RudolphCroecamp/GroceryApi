using GroceryApi.Entities;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<MasterProduct> MasterProducts => Set<MasterProduct>();

    public DbSet<RetailerOffer> RetailerOffers => Set<RetailerOffer>();
    public DbSet<User> Users => Set<User>();
    public DbSet<UserCartItem> UserCartItems => Set<UserCartItem>();
    public DbSet<UserNotification> UserNotifications => Set<UserNotification>();





    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);


        modelBuilder.Entity<MasterProduct>().ToTable("MasterProducts");
        modelBuilder.Entity<RetailerOffer>().ToTable("RetailerOffers");
        modelBuilder.Entity<UserCartItem>().ToTable("UserCartItems");
        modelBuilder.Entity<User>().ToTable("Users");



        // 2. User Entity Configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.UserId);
            entity.HasIndex(u => u.Email).IsUnique();
        });

        // 4. UserNotification Entity Configuration
        modelBuilder.Entity<UserNotification>(entity =>
        {
            entity.HasKey(n => n.NotificationId);

            // Index for fast query filtering by User and Read Status
            entity.HasIndex(n => new { n.UserId, n.IsRead });

            // User Relationship
            entity.HasOne<User>()
                  .WithMany()
                  .HasForeignKey(n => n.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // MasterProduct <-> RetailerOffer Relationship
        modelBuilder.Entity<RetailerOffer>()
            .HasOne(ro => ro.MasterProduct)
            .WithMany(mp => mp.Offers)
            .HasForeignKey(ro => ro.MasterProductId)
            .OnDelete(DeleteBehavior.Cascade);

        // RetailerOffer Unique Constraint (A store shouldn't have duplicate native items)
        modelBuilder.Entity<RetailerOffer>()
            .HasIndex(ro => new { ro.StoreName, ro.StoreItemId })
            .IsUnique();

        // UserCartItem <-> MasterProduct Relationship
        modelBuilder.Entity<UserCartItem>()
            .HasOne(c => c.MasterProduct)
            .WithMany(mp => mp.CartItems)
            .HasForeignKey(c => c.MasterProductId);

        // Prevent duplicate cart items
        modelBuilder.Entity<UserCartItem>()
            .HasIndex(c => new { c.UserId, c.MasterProductId })
            .IsUnique();
    }
}
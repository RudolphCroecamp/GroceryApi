using GroceryApi.Data;
using GroceryApi.Entities;
using Microsoft.EntityFrameworkCore;

namespace GroceryApi.Services;

public class PriceAlertBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<PriceAlertBackgroundService> _logger;

    public PriceAlertBackgroundService(IServiceProvider serviceProvider, ILogger<PriceAlertBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Price Alert Background Monitor Started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            //try
            //{
            //    using var scope = _serviceProvider.CreateScope();
            //    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                // Check tracked items in user carts against current products
                //var cartItems = await db.UserCartItems
                //    .Include(c => c.Product)
                //    .Where(c => c.NotifyOnSale)
                //    .ToListAsync(stoppingToken);

                //foreach (var cartItem in cartItems)
                //{
                //    if (cartItem.Product == null) continue;

                //    var p = cartItem.Product;

                //    // Trigger alert if product went on sale or dropped below target price
                //    if (p.OnSale == true || (cartItem.TargetPrice.HasValue && p.Price <= cartItem.TargetPrice.Value))
                //    {
                //        var existsRecently = await db.UserNotifications.AnyAsync(n =>
                //            n.UserId == cartItem.UserId &&
                //            n.Source == p.Source &&
                //            n.SourceItemId == p.SourceItemId &&
                //            n.CreatedAt > DateTime.UtcNow.AddHours(-24), stoppingToken);

                //        if (!existsRecently)
                //        {
                //            var notification = new UserNotification
                //            {
                //                UserId = cartItem.UserId,
                //                Source = p.Source,
                //                SourceItemId = p.SourceItemId,
                //                Title = $"Special Deal Alert: {p.Name}",
                //                Message = $"Item is now R{p.Price:F2} at {p.Source.ToUpper()}! (On Sale: {p.OnSale})",
                //                NewPrice = p.Price,
                //                OldPrice = p.OriginalPrice
                //            };

                //            db.UserNotifications.Add(notification);
                //        }
                //    }
            //    }

            //    await db.SaveChangesAsync(stoppingToken);
            //}
            //catch (Exception ex)
            //{
            //    _logger.LogError(ex, "Error executing price alert background service.");
            //}

            // Runs check every 15 minutes
            await Task.Delay(TimeSpan.FromMinutes(15), stoppingToken);
        }
    }
}
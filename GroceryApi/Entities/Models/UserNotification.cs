using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GroceryApi.Entities;

[Table("user_notifications")]
public class UserNotification
{
    [Key]
    [Column("notification_id")]
    public Guid NotificationId { get; set; } = Guid.NewGuid();

    [Column("user_id")]
    public Guid UserId { get; set; }

    [Column("source")]
    public string Source { get; set; } = string.Empty;

    [Column("source_item_id")]
    public string SourceItemId { get; set; } = string.Empty;

    [Column("title")]
    public string Title { get; set; } = string.Empty;

    [Column("message")]
    public string Message { get; set; } = string.Empty;

    [Column("old_price")]
    public decimal? OldPrice { get; set; }

    [Column("new_price")]
    public decimal? NewPrice { get; set; }

    [Column("is_read")]
    public bool IsRead { get; set; } = false;

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
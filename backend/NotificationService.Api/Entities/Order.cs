namespace NotificationService.Api.Entities;

public class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = OrderStatus.Placed;
    public DateTimeOffset CreatedAt { get; set; }

    public User? User { get; set; }
}

public static class OrderStatus
{
    public const string Placed = "Placed";
    public const string Shipped = "Shipped";
    public const string Delivered = "Delivered";
}

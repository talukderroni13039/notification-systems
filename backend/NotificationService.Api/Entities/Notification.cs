namespace NotificationService.Api.Entities;

public class Notification
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Type { get; set; } = NotificationType.System;
    public bool IsRead { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }

    public User? User { get; set; }
}

public static class NotificationType
{
    public const string OrderPlaced = "OrderPlaced";
    public const string OrderShipped = "OrderShipped";
    public const string System = "System";
    public const string Promotion = "Promotion";

    public static readonly string[] All = [OrderPlaced, OrderShipped, System, Promotion];
}

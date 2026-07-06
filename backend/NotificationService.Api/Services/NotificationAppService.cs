using NotificationService.Api.DTOs;
using NotificationService.Api.Entities;
using NotificationService.Api.Repositories;

namespace NotificationService.Api.Services;

public class NotificationAppService(
    INotificationRepository notifications,
    IRealtimeNotifier notifier,
    ILogger<NotificationAppService> logger) : INotificationService
{
    private static readonly (string Title, string Message, string Type)[] TestTemplates =
    [
        ("Order Placed 🎉", "Your order for Quantum Headphones (x1) totaling $89.00 has been placed successfully.", NotificationType.OrderPlaced),
        ("Order Shipped 🚚", "Your package left the warehouse and is zooming your way. ETA: 2 days.", NotificationType.OrderShipped),
        ("Heads up ⚙️", "Scheduled maintenance this Sunday 02:00-03:00 UTC. Nothing you need to do.", NotificationType.System),
        ("Flash Sale 🎁", "24 hours only: 30% off everything with code FLASH30. Go go go!", NotificationType.Promotion)
    ];

    private static int _testTemplateCursor = -1;

    public async Task<NotificationListResponse> GetPagedAsync(
        Guid userId, int page, int pageSize, bool unreadOnly, CancellationToken ct = default)
    {
        var (items, totalCount) = await notifications.GetPagedAsync(userId, page, pageSize, unreadOnly, ct);
        var unreadCount = await notifications.GetUnreadCountAsync(userId, ct);
        return new NotificationListResponse(items.Select(ToDto).ToList(), totalCount, unreadCount, page, pageSize);
    }

    public async Task<UnreadCountResponse> GetUnreadCountAsync(Guid userId, CancellationToken ct = default) =>
        new(await notifications.GetUnreadCountAsync(userId, ct));

    public async Task<NotificationDto?> MarkReadAsync(Guid notificationId, CancellationToken ct = default)
    {
        var notification = await notifications.GetByIdAsync(notificationId, ct);
        if (notification is null)
        {
            return null;
        }

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            notification.ReadAt = DateTimeOffset.UtcNow;
            await notifications.SaveChangesAsync(ct);
            logger.LogInformation("Notification {NotificationId} marked read", notificationId);

            var unreadCount = await notifications.GetUnreadCountAsync(notification.UserId, ct);
            await notifier.NotifyUnreadCountAsync(notification.UserId, unreadCount, ct);
        }

        return ToDto(notification);
    }

    public async Task<UnreadCountResponse> MarkAllReadAsync(Guid userId, CancellationToken ct = default)
    {
        var updated = await notifications.MarkAllReadAsync(userId, DateTimeOffset.UtcNow, ct);
        logger.LogInformation("Marked {Count} notifications read for user {UserId}", updated, userId);

        await notifier.NotifyUnreadCountAsync(userId, 0, ct);
        return new UnreadCountResponse(0);
    }

    public async Task<bool> DeleteAsync(Guid notificationId, CancellationToken ct = default)
    {
        var notification = await notifications.GetByIdAsync(notificationId, ct);
        if (notification is null)
        {
            return false;
        }

        var wasUnread = !notification.IsRead;
        notifications.Remove(notification);
        await notifications.SaveChangesAsync(ct);
        logger.LogInformation("Notification {NotificationId} deleted", notificationId);

        if (wasUnread)
        {
            var unreadCount = await notifications.GetUnreadCountAsync(notification.UserId, ct);
            await notifier.NotifyUnreadCountAsync(notification.UserId, unreadCount, ct);
        }

        return true;
    }

    public async Task<NotificationDto> CreateAndPushAsync(
        Guid userId, string title, string message, string type, CancellationToken ct = default)
    {
        var notification = new Notification
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Title = title,
            Message = message,
            Type = type,
            IsRead = false,
            CreatedAt = DateTimeOffset.UtcNow
        };

        await notifications.AddAsync(notification, ct);
        await notifications.SaveChangesAsync(ct);
        logger.LogInformation(
            "Notification {NotificationId} ({Type}) created for user {UserId}",
            notification.Id, type, userId);

        await PushAsync(notification, ct);
        return ToDto(notification);
    }

    public Task<NotificationDto> CreateTestNotificationAsync(Guid userId, CancellationToken ct = default)
    {
        var index = (int)((uint)Interlocked.Increment(ref _testTemplateCursor) % TestTemplates.Length);
        var (title, message, type) = TestTemplates[index];
        return CreateAndPushAsync(userId, title, message, type, ct);
    }

    private async Task PushAsync(Notification notification, CancellationToken ct)
    {
        // Persistence first, push best-effort: the notifier already swallows and
        // logs transport failures, so a SignalR outage never fails the request.
        await notifier.NotifyAsync(notification.UserId, ToDto(notification), ct);
        var unreadCount = await notifications.GetUnreadCountAsync(notification.UserId, ct);
        await notifier.NotifyUnreadCountAsync(notification.UserId, unreadCount, ct);
    }

    private static NotificationDto ToDto(Notification n) =>
        new(n.Id, n.UserId, n.Title, n.Message, n.Type, n.IsRead, n.CreatedAt, n.ReadAt);
}

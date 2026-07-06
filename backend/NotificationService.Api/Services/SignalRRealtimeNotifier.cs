using Microsoft.AspNetCore.SignalR;
using NotificationService.Api.DTOs;
using NotificationService.Api.Hubs;

namespace NotificationService.Api.Services;

public class SignalRRealtimeNotifier(
    IHubContext<NotificationHub> hubContext,
    ILogger<SignalRRealtimeNotifier> logger) : IRealtimeNotifier
{
    public const string ReceiveNotificationEvent = "ReceiveNotification";
    public const string UnreadCountChangedEvent = "UnreadCountChanged";

    public async Task NotifyAsync(Guid userId, NotificationDto notification, CancellationToken ct = default)
    {
        try
        {
            await hubContext.Clients
                .Group(NotificationHub.GroupForUser(userId))
                .SendAsync(ReceiveNotificationEvent, notification, ct);
            logger.LogInformation(
                "Pushed {Event} {NotificationId} ({Type}) to group {Group}",
                ReceiveNotificationEvent, notification.Id, notification.Type,
                NotificationHub.GroupForUser(userId));
        }
        catch (Exception ex)
        {
            // Push is best-effort: the notification is already persisted and will be
            // picked up by the next HTTP fetch, so we log and swallow.
            logger.LogError(ex,
                "Failed to push {Event} {NotificationId} to user {UserId}",
                ReceiveNotificationEvent, notification.Id, userId);
        }
    }

    public async Task NotifyUnreadCountAsync(Guid userId, int unreadCount, CancellationToken ct = default)
    {
        try
        {
            await hubContext.Clients
                .Group(NotificationHub.GroupForUser(userId))
                .SendAsync(UnreadCountChangedEvent, new UnreadCountResponse(unreadCount), ct);
            logger.LogInformation(
                "Pushed {Event} ({UnreadCount}) to group {Group}",
                UnreadCountChangedEvent, unreadCount, NotificationHub.GroupForUser(userId));
        }
        catch (Exception ex)
        {
            logger.LogError(ex,
                "Failed to push {Event} to user {UserId}", UnreadCountChangedEvent, userId);
        }
    }
}

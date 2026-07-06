using NotificationService.Api.DTOs;

namespace NotificationService.Api.Services;

/// <summary>
/// Abstracts the real-time push channel so application services never
/// depend on SignalR directly. Implementations must be best-effort:
/// a push failure must never surface as an exception to callers.
/// </summary>
public interface IRealtimeNotifier
{
    Task NotifyAsync(Guid userId, NotificationDto notification, CancellationToken ct = default);
    Task NotifyUnreadCountAsync(Guid userId, int unreadCount, CancellationToken ct = default);
}

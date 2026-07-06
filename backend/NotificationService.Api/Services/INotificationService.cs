using NotificationService.Api.DTOs;

namespace NotificationService.Api.Services;

public interface INotificationService
{
    Task<NotificationListResponse> GetPagedAsync(
        Guid userId, int page, int pageSize, bool unreadOnly, CancellationToken ct = default);
    Task<UnreadCountResponse> GetUnreadCountAsync(Guid userId, CancellationToken ct = default);
    Task<NotificationDto?> MarkReadAsync(Guid notificationId, CancellationToken ct = default);
    Task<UnreadCountResponse> MarkAllReadAsync(Guid userId, CancellationToken ct = default);
    Task<bool> DeleteAsync(Guid notificationId, CancellationToken ct = default);
    Task<NotificationDto> CreateAndPushAsync(
        Guid userId, string title, string message, string type, CancellationToken ct = default);
    Task<NotificationDto> CreateTestNotificationAsync(Guid userId, CancellationToken ct = default);
}

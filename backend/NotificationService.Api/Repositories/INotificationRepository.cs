using NotificationService.Api.Entities;

namespace NotificationService.Api.Repositories;

public interface INotificationRepository
{
    Task<Notification?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<(IReadOnlyList<Notification> Items, int TotalCount)> GetPagedAsync(
        Guid userId, int page, int pageSize, bool unreadOnly, CancellationToken ct = default);
    Task<int> GetUnreadCountAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(Notification notification, CancellationToken ct = default);
    Task<int> MarkAllReadAsync(Guid userId, DateTimeOffset readAt, CancellationToken ct = default);
    void Remove(Notification notification);
    Task SaveChangesAsync(CancellationToken ct = default);
}

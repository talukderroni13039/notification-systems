using System.Globalization;
using NotificationService.Api.DTOs;
using NotificationService.Api.Entities;
using NotificationService.Api.Repositories;

namespace NotificationService.Api.Services;

public class OrderService(
    IOrderRepository orders,
    INotificationRepository notifications,
    IRealtimeNotifier notifier,
    ILogger<OrderService> logger) : IOrderService
{
    public async Task<OrderDto?> PlaceOrderAsync(CreateOrderRequest request, CancellationToken ct = default)
    {
        if (!await orders.UserExistsAsync(request.UserId, ct))
        {
            return null;
        }

        var now = DateTimeOffset.UtcNow;
        var order = new Order
        {
            Id = Guid.NewGuid(),
            UserId = request.UserId,
            ProductName = request.ProductName,
            Quantity = request.Quantity,
            TotalAmount = request.TotalAmount,
            Status = OrderStatus.Placed,
            CreatedAt = now
        };

        var notification = new Notification
        {
            Id = Guid.NewGuid(),
            UserId = request.UserId,
            Title = "Order Placed 🎉",
            Message = string.Create(CultureInfo.InvariantCulture,
                $"Your order for {request.ProductName} (x{request.Quantity}) totaling ${request.TotalAmount:0.00} has been placed successfully."),
            Type = NotificationType.OrderPlaced,
            IsRead = false,
            CreatedAt = now
        };

        // Both repositories share the same scoped DbContext, so this single
        // SaveChanges commits the order and its notification in one transaction.
        await orders.AddAsync(order, ct);
        await notifications.AddAsync(notification, ct);
        await notifications.SaveChangesAsync(ct);
        logger.LogInformation(
            "Order {OrderId} placed by user {UserId}; notification {NotificationId} created",
            order.Id, request.UserId, notification.Id);

        // Persistence first, push best-effort (the notifier never throws).
        var dto = new NotificationDto(
            notification.Id, notification.UserId, notification.Title, notification.Message,
            notification.Type, notification.IsRead, notification.CreatedAt, notification.ReadAt);
        await notifier.NotifyAsync(request.UserId, dto, ct);
        var unreadCount = await notifications.GetUnreadCountAsync(request.UserId, ct);
        await notifier.NotifyUnreadCountAsync(request.UserId, unreadCount, ct);

        return new OrderDto(
            order.Id, order.UserId, order.ProductName, order.Quantity,
            order.TotalAmount, order.Status, order.CreatedAt);
    }
}

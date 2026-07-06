using NotificationService.Api.DTOs;

namespace NotificationService.Api.Services;

public interface IOrderService
{
    /// <summary>Returns null when the user does not exist.</summary>
    Task<OrderDto?> PlaceOrderAsync(CreateOrderRequest request, CancellationToken ct = default);
}

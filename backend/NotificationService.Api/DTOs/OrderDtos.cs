using System.ComponentModel.DataAnnotations;

namespace NotificationService.Api.DTOs;

public record CreateOrderRequest(
    [Required] Guid UserId,
    [Required, MinLength(1), MaxLength(200)] string ProductName,
    [Range(1, 1000)] int Quantity,
    [Range(0.01, 1_000_000)] decimal TotalAmount);

public record OrderDto(
    Guid Id,
    Guid UserId,
    string ProductName,
    int Quantity,
    decimal TotalAmount,
    string Status,
    DateTimeOffset CreatedAt);

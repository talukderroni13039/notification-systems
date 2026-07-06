using Microsoft.AspNetCore.Mvc;
using NotificationService.Api.DTOs;
using NotificationService.Api.Services;

namespace NotificationService.Api.Controllers;

[ApiController]
[Route("api/orders")]
public class OrdersController(IOrderService orderService) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<OrderDto>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PlaceOrder(CreateOrderRequest request, CancellationToken ct)
    {
        var order = await orderService.PlaceOrderAsync(request, ct);
        if (order is null)
        {
            return NotFound(new ProblemDetails
            {
                Title = "User not found",
                Detail = $"No user exists with id '{request.UserId}'.",
                Status = StatusCodes.Status404NotFound
            });
        }

        return CreatedAtAction(nameof(PlaceOrder), new { id = order.Id }, order);
    }
}

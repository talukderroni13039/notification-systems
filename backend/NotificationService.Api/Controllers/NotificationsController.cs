using Microsoft.AspNetCore.Mvc;
using NotificationService.Api.DTOs;
using NotificationService.Api.Services;

namespace NotificationService.Api.Controllers;

[ApiController]
[Route("api/notifications")]
public class NotificationsController(INotificationService notificationService) : ControllerBase
{
    private const int MaxPageSize = 100;

    [HttpGet]
    [ProducesResponseType<NotificationListResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetNotifications(
        [FromQuery] Guid userId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] bool unreadOnly = false,
        CancellationToken ct = default)
    {
        if (userId == Guid.Empty)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid userId",
                Detail = "A non-empty userId query parameter is required.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);
        return Ok(await notificationService.GetPagedAsync(userId, page, pageSize, unreadOnly, ct));
    }

    [HttpGet("unread-count")]
    [ProducesResponseType<UnreadCountResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetUnreadCount([FromQuery] Guid userId, CancellationToken ct)
    {
        if (userId == Guid.Empty)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid userId",
                Detail = "A non-empty userId query parameter is required.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        return Ok(await notificationService.GetUnreadCountAsync(userId, ct));
    }

    [HttpPut("{id:guid}/read")]
    [ProducesResponseType<NotificationDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        var notification = await notificationService.MarkReadAsync(id, ct);
        return notification is null ? NotificationNotFound(id) : Ok(notification);
    }

    [HttpPut("mark-all-read")]
    [ProducesResponseType<UnreadCountResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> MarkAllRead([FromQuery] Guid userId, CancellationToken ct)
    {
        if (userId == Guid.Empty)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid userId",
                Detail = "A non-empty userId query parameter is required.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        return Ok(await notificationService.MarkAllReadAsync(userId, ct));
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var deleted = await notificationService.DeleteAsync(id, ct);
        return deleted ? NoContent() : NotificationNotFound(id);
    }

    [HttpPost("test")]
    [ProducesResponseType<NotificationDto>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateTestNotification([FromQuery] Guid userId, CancellationToken ct)
    {
        if (userId == Guid.Empty)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid userId",
                Detail = "A non-empty userId query parameter is required.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        var notification = await notificationService.CreateTestNotificationAsync(userId, ct);
        return CreatedAtAction(nameof(GetNotifications), new { userId }, notification);
    }

    private NotFoundObjectResult NotificationNotFound(Guid id) =>
        NotFound(new ProblemDetails
        {
            Title = "Notification not found",
            Detail = $"No notification exists with id '{id}'.",
            Status = StatusCodes.Status404NotFound
        });
}

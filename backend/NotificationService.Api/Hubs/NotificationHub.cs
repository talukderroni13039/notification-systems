using Microsoft.AspNetCore.SignalR;

namespace NotificationService.Api.Hubs;

/// <summary>
/// Clients connect with /hubs/notifications?userId={guid} and are grouped per user
/// so pushes can target a single user across all of their tabs/devices.
/// In production the user id would come from JWT claims instead of the query string.
/// </summary>
public class NotificationHub(ILogger<NotificationHub> logger) : Hub
{
    public const string UserGroupPrefix = "user-";

    public static string GroupForUser(Guid userId) => $"{UserGroupPrefix}{userId}";

    public override async Task OnConnectedAsync()
    {
        var userId = GetUserId();
        if (userId is not null)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GroupForUser(userId.Value));
            logger.LogInformation(
                "SignalR connected: connection {ConnectionId} joined group {Group}",
                Context.ConnectionId, GroupForUser(userId.Value));
        }
        else
        {
            logger.LogWarning(
                "SignalR connection {ConnectionId} has no valid userId query parameter; no group joined",
                Context.ConnectionId);
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = GetUserId();
        if (userId is not null)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupForUser(userId.Value));
            logger.LogInformation(
                "SignalR disconnected: connection {ConnectionId} left group {Group}",
                Context.ConnectionId, GroupForUser(userId.Value));
        }

        await base.OnDisconnectedAsync(exception);
    }

    private Guid? GetUserId()
    {
        var raw = Context.GetHttpContext()?.Request.Query["userId"].ToString();
        return Guid.TryParse(raw, out var userId) ? userId : null;
    }
}

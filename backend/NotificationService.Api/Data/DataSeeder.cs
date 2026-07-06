using Microsoft.EntityFrameworkCore;
using NotificationService.Api.Entities;

namespace NotificationService.Api.Data;

public static class DataSeeder
{
    // Well-known demo user ids (documented in the README).
    public static readonly Guid AliceId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    public static readonly Guid BobId = Guid.Parse("22222222-2222-2222-2222-222222222222");

    public static async Task SeedAsync(AppDbContext db, ILogger logger, CancellationToken ct = default)
    {
        if (await db.Users.AnyAsync(ct))
        {
            logger.LogInformation("Seed skipped: users already exist");
            return;
        }

        var now = DateTimeOffset.UtcNow;

        var alice = new User { Id = AliceId, UserName = "Alice Johnson", CreatedAt = now };
        var bob = new User { Id = BobId, UserName = "Bob Martinez", CreatedAt = now };
        db.Users.AddRange(alice, bob);

        db.Notifications.AddRange(
            new Notification
            {
                Id = Guid.NewGuid(),
                UserId = AliceId,
                Title = "Welcome to OrderHub 👋",
                Message = "Your account is ready. Place your first order to see real-time notifications in action.",
                Type = NotificationType.System,
                IsRead = true,
                CreatedAt = now.AddDays(-3),
                ReadAt = now.AddDays(-3).AddMinutes(12)
            },
            new Notification
            {
                Id = Guid.NewGuid(),
                UserId = AliceId,
                Title = "Order Placed 🎉",
                Message = "Your order for Mechanical Keyboard (x1) totaling $129.99 has been placed successfully.",
                Type = NotificationType.OrderPlaced,
                IsRead = true,
                CreatedAt = now.AddDays(-2),
                ReadAt = now.AddDays(-2).AddHours(1)
            },
            new Notification
            {
                Id = Guid.NewGuid(),
                UserId = AliceId,
                Title = "Order Shipped 🚚",
                Message = "Good news! Your Mechanical Keyboard is on its way and should arrive in 2-3 days.",
                Type = NotificationType.OrderShipped,
                IsRead = false,
                CreatedAt = now.AddDays(-1)
            },
            new Notification
            {
                Id = Guid.NewGuid(),
                UserId = AliceId,
                Title = "Weekend Deal 🎁",
                Message = "Get 20% off all accessories this weekend with code WEEKEND20.",
                Type = NotificationType.Promotion,
                IsRead = false,
                CreatedAt = now.AddHours(-5)
            });

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Seeded 2 demo users and 4 notifications for {User}", alice.UserName);
    }
}

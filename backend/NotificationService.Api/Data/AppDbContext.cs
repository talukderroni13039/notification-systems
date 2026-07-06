using Microsoft.EntityFrameworkCore;
using NotificationService.Api.Entities;

namespace NotificationService.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Id).HasColumnName("id");
            entity.Property(u => u.UserName).HasColumnName("user_name").IsRequired();
            entity.Property(u => u.CreatedAt).HasColumnName("created_at");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("orders");
            entity.HasKey(o => o.Id);
            entity.Property(o => o.Id).HasColumnName("id");
            entity.Property(o => o.UserId).HasColumnName("user_id");
            entity.Property(o => o.ProductName).HasColumnName("product_name").IsRequired();
            entity.Property(o => o.Quantity).HasColumnName("quantity");
            entity.Property(o => o.TotalAmount).HasColumnName("total_amount").HasColumnType("numeric(12,2)");
            entity.Property(o => o.Status).HasColumnName("status").HasDefaultValue(OrderStatus.Placed);
            entity.Property(o => o.CreatedAt).HasColumnName("created_at");

            entity.HasOne(o => o.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.ToTable("notifications");
            entity.HasKey(n => n.Id);
            entity.Property(n => n.Id).HasColumnName("id");
            entity.Property(n => n.UserId).HasColumnName("user_id");
            entity.Property(n => n.Title).HasColumnName("title").IsRequired();
            entity.Property(n => n.Message).HasColumnName("message").IsRequired();
            entity.Property(n => n.Type).HasColumnName("type").IsRequired();
            entity.Property(n => n.IsRead).HasColumnName("is_read").HasDefaultValue(false);
            entity.Property(n => n.CreatedAt).HasColumnName("created_at");
            entity.Property(n => n.ReadAt).HasColumnName("read_at");

            entity.HasOne(n => n.User)
                .WithMany(u => u.Notifications)
                .HasForeignKey(n => n.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(n => n.CreatedAt);
            // Backs GET /api/notifications/unread-count
            entity.HasIndex(n => new { n.UserId, n.IsRead });
            // Backs the paginated newest-first list query
            entity.HasIndex(n => new { n.UserId, n.CreatedAt })
                .IsDescending(false, true);
        });
    }
}

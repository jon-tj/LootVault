using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;


namespace LootVault.Data;

public class LootContext : IdentityDbContext<User>
{
    public DbSet<Product> Products { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<Campaign> Campaigns { get; set; }
    public DbSet<User> User { get; set; }
    public DbSet<ProductReview> ProductReviews { get; set; }

    public LootContext(DbContextOptions<LootContext> options)
        : base(options)
    {
    }
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(p => p.Id);
            entity.Property(p => p.Name)
                  .IsRequired()
                  .HasMaxLength(100);
            entity.Property(p => p.Description)
                  .IsRequired()
                  .HasMaxLength(300);
            entity.Property(p => p.Price)
                  .HasColumnType("numeric(18,2)");
            entity.Property(p => p.CampaignPrice).HasColumnType("numeric(18,2)").IsRequired(false);
            entity.Property(p => p.CampaignId).IsRequired(false);
            entity.Property(p => p.CampaignEndsAt).HasColumnType("timestamp with time zone").IsRequired(false);
        });

        modelBuilder.Entity<Order>()
            .HasMany(o => o.Lines)
            .WithOne(l => l.Order)
            .HasForeignKey(l => l.OrderId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Order>()
            .Property(o => o.CreatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<Order>()
            .Property(o => o.ReceivedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<OrderLine>()
            .Property(l => l.UnitPrice)
            .HasColumnType("numeric(18,2)");

        modelBuilder.Entity<Campaign>(entity =>
        {
            entity.Property(c => c.Method)
                  .HasConversion<int>();
            entity.Property(c => c.Value)
                  .HasColumnType("numeric(18,2)");
            entity.Property(c => c.ValidFrom)
                  .HasColumnType("timestamp with time zone");
            entity.Property(c => c.ValidUntil)
                  .HasColumnType("timestamp with time zone");
            entity.HasOne(c => c.Product)
                .WithMany()
                .HasForeignKey(c => c.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(c => new { c.ProductId, c.ValidFrom, c.ValidUntil });
            // entity.Property(c => c.OriginalPrice)
            //       .HasColumnType("numeric(18,2)");
            // entity.Property(c => c.DiscountedPrice)
            //       .HasColumnType("numeric(18,2)");
        });

        modelBuilder.Entity<User>()
            .HasOne(u => u.Cart)
            .WithMany()
            .HasForeignKey(u => u.CartId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        // Seed data
        modelBuilder.Entity<Product>().HasData(
            new Product { Id = 1, Name = "Pikachu Plushie", Price = 19.99m, Category = ProductCategory.Merch, Description = "A soft and cuddly Pikachu plush toy. Pokemon fans will love this!", ImageUrl = "PikachuPlushie" },
            new Product { Id = 2, Name = "Pikachu Sticker", Price = 2.99m, Category = ProductCategory.Merch, Description = "A sticker with Pikachu! If you love pokemon this is for you!", ImageUrl = "PikachuSticker" },
            new Product { Id = 3, Name = "Pikachu Human Sized Pillow", Price = 49.99m, Category = ProductCategory.Merch, Description = "A huge Pikachu pillow for ultimate comfort!", ImageUrl = "PikachuPillow" },
            new Product { Id = 4, Name = "Minecraft Cape Cheat", Price = 4.99m, Category = ProductCategory.Buffs, Description = "Unlock an exclusive Minecraft cape with this cheat.", ImageUrl = "MinecraftCode" }
        );

        // Campaign for Pikachu Plushie
        modelBuilder.Entity<Campaign>().HasData(
            new Campaign
            {
                Id = 1,
                ProductId = 1,
                Product = null!,
                Method = DiscountMethod.Percent,
                Value = 20m,
                ValidFrom = DateTime.UtcNow,
                ValidUntil = DateTime.UtcNow.AddMonths(1)
            }
            // new Campaign { Id = 1, ProductId = 1, OriginalPrice = 19.99m, DiscountedPrice = 14.99m, Product = null!, ValidFrom = DateTime.UtcNow, ValidUntil = DateTime.UtcNow.AddMonths(1) }
        );
    }
}
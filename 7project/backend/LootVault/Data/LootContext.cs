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
        });

        // modelBuilder.Entity<User>()
        //     .HasOne(u => u.Cart)
        //     .WithOne(o => o.User)
        //     .HasForeignKey<User>(u => u.CartId)
        //     .OnDelete(DeleteBehavior.Cascade);

        // Seed data
        modelBuilder.Entity<Product>().HasData(
            new Product { Id = 1, Name = "Pikachu Plushie", Price = 19.99m, Category = ProductCategory.Merch, Description = "A soft and cuddly Pikachu plush toy.", ImageUrl = "PikachuPlushie" },
            new Product { Id = 2, Name = "Minecraft Cape Cheat", Price = 4.99m, Category = ProductCategory.Buffs, Description = "Unlock an exclusive Minecraft cape with this cheat.", ImageUrl = "MinecraftCode" }
        );

        // Campaign for Pikachu Plushie
        modelBuilder.Entity<Campaign>().HasData(
            new Campaign { Id = 1, ProductId = 1, OriginalPrice = 19.99m, DiscountedPrice = 14.99m }
        );
    }
}
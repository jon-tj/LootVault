using Microsoft.EntityFrameworkCore;
using LootVault.Model;

namespace LootVault.Data;

public class ProductContext : DbContext
{
    public DbSet<Product> Products { get; set; }

    public ProductContext(DbContextOptions<ProductContext> options)
        : base(options)
    {
    }
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Example: configure Product entity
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
        // Seed data
        modelBuilder.Entity<Product>().HasData(
            new Product { Id = 1, Name = "Plush Pikachu", Price = 19.99m, Category = ProductCategory.Merch, Description = "A soft and cuddly Pikachu plush toy.", ImageUrl = "PikachuPlushie" },
            new Product { Id = 2, Name = "Minecraft Cape Cheat", Price = 4.99m, Category = ProductCategory.Buffs, Description = "Unlock an exclusive Minecraft cape with this cheat.", ImageUrl = "MinecraftCode" }
        );
    }
}
using LootVault.Model;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;

// API Controller for Products
namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ProductsController : ControllerBase
    {
        // Simulate a product list (replace with DB later)
        private static readonly List<Product> Products = new()
        {
            new Product { Id = 1, Name = "Plush Pikachu", Price = 19.99m, Category = ProductCategory.Merch, Description = "A soft and cuddly Pikachu plush toy.", ImageUrl = "PikachuPlushie" },
            new Product { Id = 2, Name = "Minecraft Cape Cheat", Price = 4.99m, Category = ProductCategory.Buffs, Description = "Unlock an exclusive Minecraft cape with this cheat.", ImageUrl = "MinecraftCode" }
        };
        private static readonly List<ProductCategoryDto> Categories = new()
        {
            new ProductCategoryDto("Games", "🎮"),
            new ProductCategoryDto("Accessories", "🧢"),
            new ProductCategoryDto("Consoles", "🕹️"),
            new ProductCategoryDto("Merch", "👕"),
            new ProductCategoryDto("Buffs", "⚡"),
            new ProductCategoryDto("Unknown", "❓")
        };
        // GET /api/products?filter=Electronics
        [HttpGet]
        public IActionResult Get([FromQuery] string? filter)
        {
            var query = Products.AsQueryable();

            if (!string.IsNullOrEmpty(filter))
            {
                query = query.Where(p => p.Category.ToString() == filter);
            }

            var result = query.Select(p => new ProductDto
            {
                Name = p.Name,
                Price = p.Price,
                Category = p.Category,
                Description = p.Description,
                ImageUrl = p.ImageUrl
            });

            return Ok(result);
        }


        // GET /api/products/categories
        [HttpGet("categories")]
        public IActionResult GetCategories()
        {
            // return Ok(Enum.GetValues<ProductCategory>().Select(c => new { Name = c.ToString() }));
            return Ok(Categories);
        }
    }
    public record struct ProductCategoryDto(string Name, string Icon = "");
    // Simple DTO for product
    public class ProductDto
    {
        public string Name { get; set; } = "";
        public decimal Price { get; set; }
        public ProductCategory Category { get; set; }
        public string Description { get; set; } = "";
        public string ImageUrl { get; set; } = "";
    }

}

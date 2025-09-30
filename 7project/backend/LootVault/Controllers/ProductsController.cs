using LootVault.Data;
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
        private IEnumerable<Product> Products => context.Products.AsEnumerable();

        private ProductContext context;
        public ProductsController(ProductContext context)
        {
            this.context = context;
        }
        private static readonly List<ProductCategoryDto> Categories = new()
        {
            new ProductCategoryDto("Games", "🎮"),
            new ProductCategoryDto("Accessories", "🧢"),
            new ProductCategoryDto("Consoles", "🕹️"),
            new ProductCategoryDto("Merch", "👕"),
            new ProductCategoryDto("Buffs", "⚡"),
            new ProductCategoryDto("Unknown", "❓")
        };
        // GET /api/products?category=Electronics
        [HttpGet]
        public IActionResult Get([FromQuery] string? category, [FromQuery] string? name)
        {
            var query = Products.AsQueryable();

            if (!string.IsNullOrEmpty(category))
            {
                query = query.Where(p => p.Category.ToString() == category);
            }
            if (!string.IsNullOrEmpty(name))
            {
                query = query.Where(p => p.Name.Replace(" ", "-").ToLower() == name);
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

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
            new Product { Id = 1, Name = "Plush Pikachu", Price = 19.99m, Category = ProductCategory.Games },
            new Product { Id = 2, Name = "Cheat Code X", Price = 4.99m, Category = ProductCategory.Accessories }
        };

        // GET /api/products
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(Products.Select(p => new ProductDto { Name = p.Name, Price = p.Price, Category = p.Category }));
        }

        // GET /api/products/categories
        [HttpGet("categories")]
        public IActionResult GetCategories()
        {
            return Ok(Enum.GetValues<ProductCategory>().Select(c => new { Name = c.ToString() }));
        }
    }

    // Simple DTO for product
    public class ProductDto
    {
        public string Name { get; set; } = "";
        public decimal Price { get; set; }
        public ProductCategory Category { get; set; }
    }

}

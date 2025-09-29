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
        private static readonly List<ProductDto> Products = new()
        {
            new ProductDto { Id = 1, Name = "Plush Pikachu", Price = 19.99m },
            new ProductDto { Id = 2, Name = "Cheat Code X", Price = 4.99m }
        };

        // GET /api/products
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(Products);
        }
    }

    // Simple DTO for product
    public class ProductDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public decimal Price { get; set; }
    }
}

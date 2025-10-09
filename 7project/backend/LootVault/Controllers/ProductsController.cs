using LootVault.Services;
using LootVault.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;

// API Controller for Products
namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ProductsController : ControllerBase
    {

        private ProductService products;
        public ProductsController(ProductService products)
        {
            this.products = products;
        }

        // GET /api/products?category=Electronics
        [HttpGet]
        public IActionResult Get([FromQuery] string? category, [FromQuery] string? name)
        {
            return Ok(products.GetProducts(category, name));
        }


        // GET /api/products/categories
        [HttpGet("categories")]
        public IActionResult GetCategories()
        {
            // return Ok(Enum.GetValues<ProductCategory>().Select(c => new { Name = c.ToString() }));
            return Ok(products.GetCategories());
        }

        // [Authorize(Roles = "Admin")]
        // [HttpPost]
        // public IActionResult Create([FromBody] ProductDto dto) => CreatedAtAction(nameof(GetPublic), new { id = 2 }, dto);
    }
}

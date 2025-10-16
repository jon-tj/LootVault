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

        // GET /api/products/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var product = await products.GetProductByIdAsync(id);
            if (product == null) return NotFound();
            return Ok(product);
        }

        // Post /api/products
        // [Authorize(Roles = "Admin")]
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create()
        {
            var form = await Request.ReadFormAsync();
            var file = form.Files.FirstOrDefault();

            // Parse and validate input
            if (!decimal.TryParse(form["price"], out var price))
                return BadRequest("Invalid price.");

            var categoryString = form["category"];
            if (!Enum.TryParse<ProductCategory>(categoryString, true, out var category))
                category = ProductCategory.Unknown;

            var product = new Product
            {
                Name = form["name"],
                Description = form["description"],
                Price = decimal.Parse(form["price"]),
                Category = Enum.Parse<ProductCategory>(form["category"])
            };

            var created = await products.CreateProductAsync(product, file);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }


        // PUT /api/products/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id)
        {
            var form = await Request.ReadFormAsync();
            var file = form.Files.FirstOrDefault();

            var product = new Product
            {
                Id = id,
                Name = form["name"],
                Price = decimal.Parse(form["price"])
            };

            var updated = await products.UpdateProductAsync(product, file);
            if (!updated) return BadRequest("Update failed");

            return NoContent();
        }


        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await products.DeleteProductAsync(id);
            if (!deleted) return NotFound();
            return NoContent();
        }

    }
}

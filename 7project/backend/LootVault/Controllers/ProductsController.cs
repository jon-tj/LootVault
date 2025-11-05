using LootVault.Services;
using LootVault.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;
using LootVault.Hubs;

namespace LootVault.Controllers
{
    /// <summary>
    /// Manages products including listing, creating, updating, deleting, and recommendations.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class ProductsController : ControllerBase
    {
        private readonly IHubContext<ProductHub> _productHub;
        private readonly IProductService _products;
        private readonly ICampaignService _campaigns;
        private readonly ILogger<ProductsController> _logger;

        public ProductsController(IProductService products, ILogger<ProductsController> logger, IHubContext<ProductHub> productHub, ICampaignService campaigns)
        {
            _products = products;
            _logger = logger;
            _productHub = productHub;
            _campaigns = campaigns;
        }
        private static ProductSlim ToSlim(Product p) => new(p.Id, p.Name, p.Description, p.Price, (int)p.Category, p.ImageUrl, p.CampaignPrice);


        // GET /api/products?category=Electronics
        /// <summary>
        /// Retrieves a paginated list of products filtered by optional category and name.
        /// </summary>
        [HttpGet]
        public IActionResult Get([FromQuery] string? category, [FromQuery] string? name, [FromQuery] int page = 1, [FromQuery] int itemsPerPage = 15)
        {
            if (itemsPerPage > 20)
                return BadRequest("Cannot get more than 20 items per request");
            var pageOffset = (page - 1) * itemsPerPage;
            return Ok(_products.GetProducts(category, name).Skip(pageOffset).Take(itemsPerPage).AsEnumerable());
        }

        // GET /api/products/categories
        /// <summary>
        /// Returns all product categories.
        /// </summary>
        [HttpGet("categories")]
        public IActionResult GetCategories()
        {
            return Ok(_products.GetCategories());
        }

        // GET /api/products/{id}
        /// <summary>
        /// Retrieves a product by its ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var product = await _products.GetProductByIdAsync(id);
            if (product == null) return NotFound();
            return Ok(product);
        }


        // GET /api/products/{id}/recommendations
        /// <summary>
        /// Retrieves recommended products based on a given product ID.
        /// </summary>
        [HttpGet("{id}/recommendations")]
        public async Task<IActionResult> GetRecommendationsById(int id)
        {
            var product = await _products.GetProductByIdAsync(id);
            if (product == null) return NotFound();

            return Ok(_products.GetProducts(product.Category.ToString(), product.Name, SearchMatchRequirement.Any));
        }

        // POST /api/products
        /// <summary>
        /// Creates a new product. Requires Admin role.
        /// </summary>
        [HttpPost]
        // [AllowAnonymous] // keep anonymous for testing
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create()
        {
            // Log the roles of the current user
            var roles = User.Claims
                .Where(c => c.Type == ClaimTypes.Role)
                .Select(c => c.Value)
                .ToList();

            _logger.LogInformation("Create called by user {User}, roles: {Roles} ..", User.Identity?.Name ?? "Anonymous", string.Join(", ", roles));

            var form = await Request.ReadFormAsync();
            if (string.IsNullOrEmpty(form["name"]) || string.IsNullOrEmpty(form["description"]))
                return BadRequest();

            var file = form.Files.FirstOrDefault();
            var imageUrl = form["imageUrl"].FirstOrDefault();

            if (!decimal.TryParse(form["price"], out var price))
                return BadRequest("Invalid price.");

            var categoryString = form["category"];
            if (!Enum.TryParse<ProductCategory>(categoryString, true, out var category))
                category = ProductCategory.Unknown;

            var product = new Product
            {
                Name = form["name"]!,
                Description = form["description"]!,
                Price = price,
                Category = category,
                ImageUrl = imageUrl ?? string.Empty
            };

            var created = await _products.CreateProductAsync(product, file);
            await _productHub.Clients.All.SendAsync("productChanged", new { kind = "added", product = ToSlim(created) });
            _logger.LogInformation("Broadcast product {Kind} id={Id}", "added", created.Id);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        // PUT /api/products/{id}
        /// <summary>
        /// Updates an existing product. Requires Admin role.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id)
        {
            var form = await Request.ReadFormAsync();
            if (string.IsNullOrEmpty(form["name"]) || string.IsNullOrEmpty(form["description"]) || string.IsNullOrEmpty(form["price"]) || string.IsNullOrEmpty(form["category"]))
                return BadRequest();

            if (!Enum.TryParse<ProductCategory>(form["category"], true, out var category))
                return BadRequest("Invalid product category");

            var file = form.Files.FirstOrDefault();
            var imageUrl = form["imageUrl"].FirstOrDefault();

            var product = new Product
            {
                Id = id,
                Name = form["name"]!,
                Description = form["description"]!,
                Price = decimal.Parse(form["price"]!),
                Category = (ProductCategory)int.Parse(form["category"]!),
                ImageUrl = imageUrl ?? string.Empty
            };

            var updatedOk = await _products.UpdateProductAsync(product, file);
            if (!updatedOk) return BadRequest("Update failed");

            await _campaigns.RecomputeNowAsync(id); // Consider campaign price updates only when the price changes

            var updated = await _products.GetProductByIdAsync(id);

            if (updated is not null)
            {
                await _productHub.Clients.All.SendAsync("productChanged", new { kind = "updated", product = ToSlim(updated) });
                _logger.LogInformation("Broadcast product {Kind} id={Id}", "updated", id);
            }

            return NoContent();
        }

        // DELETE /api/products/{id}
        /// <summary>
        /// Deletes a product by ID. Requires Admin role.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await _products.DeleteProductAsync(id);
            if (!deleted) return NotFound();
            await _productHub.Clients.All.SendAsync("productChanged", new { kind = "deleted", id = id });
            _logger.LogInformation("Broadcast product {Kind} id={Id}", "deleted", id);
            return NoContent();
        }
    }
}

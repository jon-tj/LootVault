using LootVault.Model;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;

// API Controller for Campaigns
namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CampaignsController : ControllerBase
    {
        // Simulate a product list (replace with DB later)
        private static readonly List<Campaign> Campaigns = new()
        {
            new Campaign { Id = 1, ProductName = "Plush Pikachu", OriginalPrice = 19.99m, DiscountedPrice = 14.99m, Category = ProductCategory.Games },
            new Campaign { Id = 2, ProductName = "Cheat Code X", OriginalPrice = 4.99m, DiscountedPrice = 2.99m, Category = ProductCategory.Accessories }
        };

        // GET /api/products
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(Campaigns.Select(p => new CampaignDto { Name = p.ProductName, OriginalPrice = p.OriginalPrice, DiscountedPrice = p.DiscountedPrice, Category = p.Category }));
        }

        // GET /api/products/categories
        [HttpGet("categories")]
        public IActionResult GetCategories()
        {
            return Ok(Enum.GetValues<ProductCategory>().Select(c => new { Name = c.ToString() }));
        }
    }

    // Simple DTO for product
    public class CampaignDto
    {
        public string Name { get; set; } = "";
        public decimal OriginalPrice { get; set; }
        public decimal DiscountedPrice { get; set; }
        public ProductCategory Category { get; set; }
    }

}

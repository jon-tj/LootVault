using LootVault.Services;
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
            new Campaign { ProductId = 1, OriginalPrice = 19.99m, DiscountedPrice = 14.99m },
        };

        private CampaignService campaigns;
        public CampaignsController(CampaignService campaigns)
        {
            this.campaigns = campaigns;
        }

        // GET /api/campaigns?category=Electronics
        [HttpGet]
        public IActionResult Get([FromQuery] string? category, [FromQuery] string? name)
        {
            return Ok(campaigns.GetCampaigns(category, name));
        }
    }

}

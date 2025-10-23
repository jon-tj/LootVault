using LootVault.Services;
using LootVault.Model;
using Microsoft.AspNetCore.Mvc;

// API Controller for Campaigns
namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CampaignsController : ControllerBase
    {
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

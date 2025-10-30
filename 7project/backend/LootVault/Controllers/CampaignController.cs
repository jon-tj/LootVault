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
        private ICampaignService campaigns;

        public CampaignsController(ICampaignService campaigns)
        {
            this.campaigns = campaigns;
        }

         // GET /api/campaigns?category=Electronics&name=BlackFriday
        /// <summary>
        /// Retrieves campaigns, optionally filtered by category or name.
        /// </summary>
        /// <param name="category">Optional category to filter campaigns.</param>
        /// <param name="name">Optional campaign name to filter by.</param>
        /// <returns>A list of campaigns matching the provided filters.</returns>
        /// <response code="200">Returns the filtered or full list of campaigns.</response>
        [HttpGet]
        public IActionResult Get([FromQuery] string? category, [FromQuery] string? name)
        {
            return Ok(campaigns.GetCampaigns(category, name));
        }
    }
}

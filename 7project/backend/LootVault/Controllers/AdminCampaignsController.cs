using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LootVault.Services;

namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/admin/campaigns")]
    [Authorize(Roles = "Admin")]
    public class AdminCampaignsController : ControllerBase
    {
        private readonly CampaignService _campaignService;

        public AdminCampaignsController(CampaignService campaignService)
        {
            _campaignService = campaignService;
        }

        // GET /api/admin/campaigns?name=...&category=...
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? name, [FromQuery] string? category)
        {
            var campaigns = await _campaignService.GetAllCampaignsForAdminAsync(name, category);
            return Ok(campaigns);
        }

        // GET /api/admin/campaigns/{id}
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var dto = await _campaignService.GetCampaignByIdForAdminAsync(id);
            return dto is null ? NotFound() : Ok(dto);
        }

        // POST /api/admin/campaigns
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateCampaignRequest request)
        {
            if (request.ValidFrom > request.ValidUntil)
                return BadRequest(new { error = "ValidFrom must be before ValidUntil." });

            try
            {
                var created = await _campaignService.CreateCampaignAsync(request);
                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (KeyNotFoundException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        // DELETE /api/admin/campaigns/{id}
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _campaignService.DeleteCampaignAsync(id);
            if (!success) return NotFound(new { error = "Campaign not found" });
            return NoContent();
        }
    }
}

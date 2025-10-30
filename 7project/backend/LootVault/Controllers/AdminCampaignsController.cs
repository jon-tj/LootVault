using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LootVault.Services;

namespace LootVault.Controllers
{
    /// <summary>
    /// Provides administrative operations for managing campaigns,
    /// including creation, retrieval, and deletion.
    /// </summary>
    [ApiController]
    [Route("api/admin/campaigns")]
    [Authorize(Roles = "Admin")]
    public class AdminCampaignsController : ControllerBase
    {
        private readonly ICampaignService _campaignService;

        public AdminCampaignsController(ICampaignService campaignService)
        {
            _campaignService = campaignService;
        }

        // GET /api/admin/campaigns?name=...&category=...
        /// <summary>
        /// Retrieves all campaigns, optionally filtered by name or category.
        /// </summary>
        /// <param name="name">Optional campaign name filter.</param>
        /// <param name="category">Optional campaign category filter.</param>
        /// <returns>A list of campaigns matching the filters.</returns>
        /// <response code="200">Returns the list of campaigns.</response>
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? name, [FromQuery] string? category)
        {
            var campaigns = await _campaignService.GetAllCampaignsForAdminAsync(name, category);
            return Ok(campaigns);
        }

        // GET /api/admin/campaigns/{id}
        /// <summary>
        /// Retrieves a specific campaign by its unique ID.
        /// </summary>
        /// <param name="id">The ID of the campaign to retrieve.</param>
        /// <returns>The campaign details if found.</returns>
        /// <response code="200">Returns the requested campaign.</response>
        /// <response code="404">If no campaign with the given ID exists.</response>
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var dto = await _campaignService.GetCampaignByIdForAdminAsync(id);
            return dto is null ? NotFound() : Ok(dto);
        }

        // POST /api/admin/campaigns
        /// <summary>
        /// Creates a new campaign.
        /// </summary>
        /// <param name="request">The campaign creation request payload.</param>
        /// <returns>The created campaign object.</returns>
        /// <response code="201">Campaign successfully created.</response>
        /// <response code="400">If the request is invalid or contains inconsistent dates.</response>
        /// <response code="409">If a campaign with conflicting data already exists.</response>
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
        /// <summary>
        /// Deletes a campaign by its ID.
        /// </summary>
        /// <param name="id">The ID of the campaign to delete.</param>
        /// <returns>No content if successful.</returns>
        /// <response code="204">Campaign successfully deleted.</response>
        /// <response code="404">If the campaign was not found.</response>
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _campaignService.DeleteCampaignAsync(id);
            if (!success) return NotFound(new { error = "Campaign not found" });
            return NoContent();
        }
    }
}

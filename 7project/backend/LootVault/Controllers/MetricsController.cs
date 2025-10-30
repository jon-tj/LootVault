using Microsoft.AspNetCore.Mvc;
using LootVault.Monitoring;

namespace LootVault.Controllers
{
    /// <summary>
    /// Manages products including listing, creating, updating, deleting, and recommendations.
    /// </summary>
    [ApiController]
    [Route("api/metrics")]
    public class MetricsController : ControllerBase
    {
        // POST /api/metrics/pageview
        /// <summary>
        /// Records a page view event for a given path.
        /// </summary>
        /// <param name="dto">The page view DTO containing the path.</param>
        [HttpPost("pageview")]
        public IActionResult RecordPageView([FromBody] PageViewDto dto)
        {
            var p = NormalizePath(dto.Path);
            AppMetrics.PageViews.WithLabels(p).Inc();
            return Ok();
        }

        private static string NormalizePath(string path)
            => string.IsNullOrWhiteSpace(path) ? "unknown" : path.ToLowerInvariant();
    }

    public record PageViewDto(string Path);
}

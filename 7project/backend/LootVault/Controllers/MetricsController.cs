using Microsoft.AspNetCore.Mvc;
using LootVault.Monitoring;

namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/metrics")]
    public class MetricsController : ControllerBase
    {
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

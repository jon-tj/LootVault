using Prometheus;

namespace LootVault.Monitoring
{
    public static class AppMetrics
    {
        public static readonly Counter PageViews =
            Metrics.CreateCounter(
                "frontend_pageviews_total",
                "Number of SPA page views reported by the frontend.",
                new CounterConfiguration { LabelNames = new[] { "path" } }
            );

        public static readonly Counter ApiRequests =
            Metrics.CreateCounter(
                "backend_api_requests_total",
                "Number of backend API requests.",
                new CounterConfiguration { LabelNames = new[] { "endpoint", "method" } }
            );
    }
}

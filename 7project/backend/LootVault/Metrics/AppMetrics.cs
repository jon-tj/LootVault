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

        public static readonly Counter HttpRequestsTotal =
            Metrics.CreateCounter(
                "backend_http_requests_total",
                "Total HTTP requests by route, method, and status code.",
                new CounterConfiguration { LabelNames = new[] { "route", "method", "code" } }
            );

        public static readonly Counter UnhandledExceptionsTotal =
            Metrics.CreateCounter(
                "backend_unhandled_exceptions_total",
                "Unhandled exceptions by route and exception type.",
                new CounterConfiguration { LabelNames = new[] { "route", "exception" } }
            );
    }
}

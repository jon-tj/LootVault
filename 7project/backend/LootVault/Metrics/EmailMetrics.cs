using Prometheus;
namespace LootVault.Monitoring;

public static class EmailMetrics
{
    public static readonly Counter EmailsSentTotal =
        Metrics.CreateCounter(
            "lootvault_emails_sent_total",
            "Total emails attempted by template and transport.",
            new CounterConfiguration { LabelNames = new[] { "template", "transport", "status" } });

    public static readonly Histogram EmailSendDurationSeconds =
        Metrics.CreateHistogram(
            "lootvault_email_send_duration_seconds",
            "Email send duration in seconds by template and transport.",
            new HistogramConfiguration
            {
                LabelNames = new[] { "template", "transport", "status" },
                Buckets = Histogram.ExponentialBuckets(0.1, 2, 8)
            });
}

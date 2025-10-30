using System.Diagnostics;
using LootVault.Monitoring;

namespace LootVault.Services.Email;

public sealed class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;
    private readonly string _templatesPath;

    private readonly IEmailTransport[] transportServices;

    private string FromName => Environment.GetEnvironmentVariable("FROM_EMAIL") ?? _config.GetValue<string>("Email:FromName") ?? "LootVault";

    public EmailService(
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<EmailService> logger,
        IWebHostEnvironment env,
        MailgunTransport mailgun,
        GmailTransport gmail)
    {
        _config = config;
        _logger = logger;
        _templatesPath = Path.Combine(env.ContentRootPath, "Templates");
        transportServices = [mailgun, gmail];
    }

    public async Task SendOrderConfirmationAsync(
        string toEmail,
        string customerName,
        IEnumerable<OrderEmailItem> items,
        decimal totalPrice,
        string? orderUrl = null,
        string? subjectOverride = null)
    {
        var date = DateTime.UtcNow.ToString("MMMM d, yyyy");
        var year = DateTime.UtcNow.Year;
        var itemList = items.ToList();
        var top3 = itemList.Take(3).ToList();
        var extraCount = Math.Max(0, itemList.Count - 3);

        string ItemHtml(OrderEmailItem i)
        {
            var title = System.Net.WebUtility.HtmlEncode(i.Title);
            var img = string.IsNullOrWhiteSpace(i.ImageUrl)
                ? ""
                : $"<img alt='' src='{System.Net.WebUtility.HtmlEncode(i.ImageUrl!)}' style='width:44px;height:44px;object-fit:cover;border-radius:8px;margin-right:12px;border:1px solid #eee;' />";

            var priceHtml = i.Price.HasValue ? $"${i.Price.Value:0.00}" : "";

            return $@"
            <div style='display:flex;align-items:center;justify-content:space-between;border:1px solid #eee;border-radius:12px;padding:12px 14px;margin-top:10px;'>
                <div style='display:flex;align-items:center;min-width:0;'>
                    {img}
                    <div style='font-size:15px;color:#111;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'>{title}</div>
                </div>
                <div style='font-size:15px;color:#111;margin-left:16px;white-space:nowrap;'>{priceHtml}</div>
            </div>";
        }

        var orderItemsHtml = string.Join("", top3.Select(ItemHtml));

        var orderItemsText = string.Join("\n", top3.Select(i =>
        {
            var price = i.Price.HasValue ? $" — ${i.Price.Value:0.00}" : "";
            return $"- {i.Title}{price}";
        }));


        var buttonHtml = string.IsNullOrWhiteSpace(orderUrl)
            ? ""
            : $"<div style='margin-top:20px;'><a href='{orderUrl}' style='display:inline-block;padding:12px 18px;background:#111827;color:#fff;text-decoration:none;border-radius:8px;'>View order</a></div>";
        var buttonText = string.IsNullOrWhiteSpace(orderUrl) ? "" : $"View order: {orderUrl}";

        var htmlTemplate = File.ReadAllText(Path.Combine(_templatesPath, "OrderConfirmation.html"));
        var textTemplate = File.ReadAllText(Path.Combine(_templatesPath, "OrderConfirmation.txt"));

        string html = htmlTemplate
            .Replace("{{Name}}", customerName)
            .Replace("{{Date}}", date)
            .Replace("{{Total}}", totalPrice.ToString("0.00"))
            .Replace("{{OrderItemsHtml}}", orderItemsHtml)
            .Replace("{{ExtraItemsHtml}}", extraCount > 0 ? $"<div>+ {extraCount} more item(s)</div>" : "")
            .Replace("{{ButtonHtml}}", buttonHtml)
            .Replace("{{Year}}", year.ToString());

        string text = textTemplate
            .Replace("{{Name}}", customerName)
            .Replace("{{Date}}", date)
            .Replace("{{Total}}", totalPrice.ToString("0.00"))
            .Replace("{{OrderItemsText}}", orderItemsText)
            .Replace("{{ExtraItemsText}}", extraCount > 0 ? $"+ {extraCount} more item(s)" : "")
            .Replace("{{ButtonText}}", buttonText);

        var subject = subjectOverride ?? "Your LootVault order confirmation";
        await SendAsync(toEmail, subject, html, text, templateName: "order_confirmation");
    }

    public async Task SendWelcomeEmailAsync(string toEmail, string customerName, string verifierUrl, string? subjectOverride = null)
    {
        var templates = new
        {
            Html = File.ReadAllText(Path.Combine(_templatesPath, "Welcome.html")),
            Text = File.ReadAllText(Path.Combine(_templatesPath, "Welcome.txt"))
        };

        var replacements = new Dictionary<string, string>
        {
            ["{{Name}}"] = customerName,
            ["{{VerifierUrl}}"] = verifierUrl,
            ["{{Year}}"] = DateTime.UtcNow.Year.ToString()
        };

        string ReplacePlaceholders(string template) =>
            replacements.Aggregate(template, (current, pair) => current.Replace(pair.Key, pair.Value));

        string html = ReplacePlaceholders(templates.Html);
        string text = ReplacePlaceholders(templates.Text);

        var subject = subjectOverride ?? "Welcome to LootVault!";
        await SendAsync(toEmail, subject, html, text, templateName: "welcome");
    }

    private async Task SendAsync(string toEmail, string subject, string html, string text, string templateName)
    {
        var attempts = transportServices.Where(s => s.IsConfigured).AsEnumerable();

        if (attempts.Count() == 0)
            throw new InvalidOperationException("No email transport is configured (Mailgun nor Gmail).");

        foreach (var t in attempts)
        {
            var status = "failure";
            var sw = Stopwatch.StartNew();
            try
            {
                await t.SendAsync(toEmail, subject, html, text, FromName);
                status = "success";
                EmailMetrics.EmailsSentTotal.WithLabels(templateName, t.Name, status).Inc();
                _logger.LogInformation("Email sent via {Transport}", t.Name);
                return;
            }
            catch (Exception ex)
            {
                EmailMetrics.EmailsSentTotal.WithLabels(templateName, t.Name, status).Inc();
                _logger.LogWarning(ex, "Send via {Transport} failed; trying next if available.", t.Name);
            }
            finally
            {
                sw.Stop();
                EmailMetrics.EmailSendDurationSeconds
                    .WithLabels(templateName, t.Name, status)
                    .Observe(sw.Elapsed.TotalSeconds);
            }
        }

        throw new InvalidOperationException("All email transports failed.");
    }
}

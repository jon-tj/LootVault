using System.Net.Http.Headers;
using System.Text;

namespace LootVault.Services.Email;

public sealed class MailgunTransport : IEmailTransport
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<MailgunTransport> _logger;

    public MailgunTransport(IHttpClientFactory httpClientFactory, IConfiguration config, ILogger<MailgunTransport> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    private string? Domain => _config.GetValue<string>("Mailgun:Domain");
    private string? ApiKey => _config.GetValue<string>("Mailgun:ApiKey");

    public string Name => "Mailgun";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Domain) && !string.IsNullOrWhiteSpace(ApiKey) && Domain != "change_me" && ApiKey != "change_me";

    public async Task SendAsync(string toEmail, string subject, string html, string text, string fromName)
    {
        if (!IsConfigured)
            throw new InvalidOperationException("Mailgun is not configured.");

        var client = _httpClientFactory.CreateClient("Mailgun");
        var from = $"{fromName} <no-reply@{Domain}>";

        var form = new Dictionary<string, string>
        {
            ["from"] = from,
            ["to"] = toEmail,
            ["subject"] = subject,
            ["text"] = text,
            ["html"] = html
        };

        var response = await client.PostAsync("", new FormUrlEncodedContent(form));
        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync();
            _logger.LogError("Mailgun send failed ({Status}): {Body}", response.StatusCode, body);
            throw new InvalidOperationException($"Mailgun send failed: {response.StatusCode}");
        }
    }
}

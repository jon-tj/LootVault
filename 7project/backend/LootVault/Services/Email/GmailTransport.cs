using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace LootVault.Services.Email;

public sealed class GmailTransport : IEmailTransport
{
    private readonly IConfiguration _config;
    private readonly ILogger<GmailTransport> _logger;

    public GmailTransport(IConfiguration config, ILogger<GmailTransport> logger)
    {
        _config = config;
        _logger = logger;
    }

    private string? Username => Environment.GetEnvironmentVariable("GMAIL_USERNAME") ?? _config["Gmail:Username"];
    private string? Password => Environment.GetEnvironmentVariable("GMAIL_PASSWORD") ?? _config["Gmail:Password"];
    private string? FromName => Environment.GetEnvironmentVariable("FROM_EMAIL") ?? _config["Email:FromName"] ?? "LootVault";

    public string Name => "Gmail";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Username) && !string.IsNullOrWhiteSpace(Password) && Username != "change_me" && Password != "change_me";

    public async Task SendAsync(string toEmail, string subject, string html, string text, string fromName)
    {
        if (!IsConfigured) throw new InvalidOperationException("Gmail SMTP is not configured.");

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(fromName ?? FromName, Username));
        message.To.Add(MailboxAddress.Parse(toEmail));
        message.Subject = subject;

        var builder = new BodyBuilder
        {
            TextBody = text,
            HtmlBody = html
        };
        message.Body = builder.ToMessageBody();

        using var smtp = new SmtpClient();
        try
        {
            await smtp.ConnectAsync("smtp.gmail.com", 587, SecureSocketOptions.StartTls);
            await smtp.AuthenticateAsync(Username, Password);
            await smtp.SendAsync(message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Gmail SMTP send failed");
            throw new InvalidOperationException("Gmail SMTP send failed", ex);
        }
        finally
        {
            try { await smtp.DisconnectAsync(true); } catch { /* ignore */ }
        }
    }
}

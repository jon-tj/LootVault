namespace LootVault.Services.Email;

public interface IEmailTransport
{
    Task SendAsync(string toEmail, string subject, string html, string text, string fromName);
    bool IsConfigured { get; }
    string Name { get; }
}

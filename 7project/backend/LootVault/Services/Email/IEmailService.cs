namespace LootVault.Services.Email;

public interface IEmailService
{
    Task SendOrderConfirmationAsync(
        string toEmail,
        string customerName,
        IEnumerable<OrderEmailItem> items,
        decimal totalPrice,
        string? orderUrl = null,
        string? subjectOverride = null);

    Task SendWelcomeEmailAsync(
        string toEmail,
        string customerName,
        string verifierUrl,
        string? subjectOverride = null);
}

public sealed class OrderEmailItem
{
    public string Title { get; init; } = default!;
    public string? ImageUrl { get; init; }
    public decimal? Price { get; init; }
}

using LootVault.Model;

namespace LootVault.Data
{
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
            string? subjectOverride = null);
    }
}

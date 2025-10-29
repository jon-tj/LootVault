using LootVault.Services;
using LootVault.Model;
using Microsoft.AspNetCore.Mvc;

namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/email")]
    public class EmailTestController : ControllerBase
    {
        private readonly IEmailService _emailService;

        public EmailTestController(IEmailService emailService)
        {
            _emailService = emailService;
        }

        [HttpPost("order-confirmation")]
        public async Task<IActionResult> SendOrderEmail()
        {
            var baseUrl = $"{Request.Scheme}://{Request.Host}/api/images";

            var items = new List<OrderEmailItem>
            {
                new() { Title = "Demo Product 1", ImageUrl = $"{baseUrl}/random?width=300&type=jpg", Price = 19.99m },
                new() { Title = "Demo Product 2", ImageUrl = $"{baseUrl}/random?width=300&type=jpg", Price = 29.99m },
                new() { Title = "Demo Product 3", ImageUrl = $"{baseUrl}/random?width=300&type=jpg", Price = 24.99m },
                new() { Title = "Demo Product 4", Price = 15.99m }
            };

            await _emailService.SendOrderConfirmationAsync(
                toEmail: "imply-judge-fondly@duck.com",
                customerName: "Avery",
                items: items,
                totalPrice: 90.96m,
                orderUrl: $"{Request.Scheme}://{Request.Host}/orders/123"
            );

            return Ok("Order confirmation email sent!");
        }

        [HttpPost("welcome")]
        public async Task<IActionResult> SendWelcomeEmail()
        {
            await _emailService.SendWelcomeEmailAsync(
                toEmail: "imply-judge-fondly@duck.com",
                verifierUrl: $"{Request.Scheme}://{Request.Host}/verify?token=abc123",
                customerName: "Avery"
            );

            return Ok("Welcome email sent!");
        }
    }
}

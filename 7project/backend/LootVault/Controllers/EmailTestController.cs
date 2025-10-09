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
                new() { Title = "Cheat Code", ImageUrl = $"{baseUrl}/CheatCode.png", Price = 19.99m },
                new() { Title = "Minecraft Code", ImageUrl = $"{baseUrl}/MinecraftCode.png", Price = 29.99m },
                new() { Title = "Pikachu Plushie", ImageUrl = $"{baseUrl}/PikachuPlushie.png", Price = 24.99m },
                new() { Title = "Mystery Bonus Item", Price = 0m }
            };

            await _emailService.SendOrderConfirmationAsync(
                toEmail: "imply-judge-fondly@duck.com",
                customerName: "Avery",
                items: items,
                totalPrice: 74.97m,
                orderUrl: "https://link_to_order_confirmation.com/orders/123"
            );

            return Ok("Order confirmation email sent!");
        }

        [HttpPost("welcome")]
        public async Task<IActionResult> SendWelcomeEmail()
        {
            await _emailService.SendWelcomeEmailAsync(
                toEmail: "imply-judge-fondly@duck.com",
                verifierUrl: "https://link_to_verification.com/verify?token=abc123",
                customerName: "Avery"
            );

            return Ok("Welcome email sent!");
        }
    }
}

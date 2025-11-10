using LootVault.Services.Email;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace LootVault.Controllers
{
    /// <summary>
    /// Handles sending test and demo emails such as order confirmations and welcome emails.
    /// </summary>
    [ApiController]
    [Route("api/email")]
    [Authorize(Roles = "Admin")]
    public class EmailTestController : ControllerBase
    {
        private readonly IEmailService _emailService;

        public EmailTestController(IEmailService emailService)
        {
            _emailService = emailService;
        }

        // POST /api/email/order-confirmation
        /// <summary>
        /// Sends a sample order confirmation email to a test recipient.
        /// </summary>
        /// <remarks>
        /// This endpoint is intended for testing the email service.
        /// It generates a mock order with demo items and sends a confirmation email.
        /// </remarks>
        /// <returns>A confirmation message when the email is sent successfully.</returns>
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

        // POST /api/email/welcome
        /// <summary>
        /// Sends a sample welcome email to a test recipient.
        /// </summary>
        /// <remarks>
        /// Demonstrates the welcome email template and verification link generation.
        /// </remarks>
        /// <returns>A confirmation message when the email is sent successfully.</returns>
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

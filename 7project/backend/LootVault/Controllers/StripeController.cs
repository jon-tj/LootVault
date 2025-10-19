using Microsoft.AspNetCore.Mvc;
using Stripe.Checkout;

[Route("api/[controller]")]
[ApiController]
public class StripeController(ILogger<StripeController> logger) : ControllerBase
{
    [HttpPost("create-checkout-session")]
    public async Task<IActionResult> CreateCheckoutSessionAsync([FromBody] CheckoutRequest request)
    {
        var lineItems = request.Items.Select(item => new SessionLineItemOptions
        {
            PriceData = new SessionLineItemPriceDataOptions
            {
                UnitAmount = (long)(item.UnitPrice * 100), // In cents
                Currency = "nok",
                ProductData = new SessionLineItemPriceDataProductDataOptions
                {
                    Name = item.ProductName ?? "Unnamed Product",
                    Description = "Product at LootVault" //TODO: replace with actual description
                }
            },
            Quantity = item.Quantity
        }).ToList();

        var sessionOptions = new SessionCreateOptions
        {
            PaymentMethodTypes = ["card"],
            LineItems = lineItems,
            Mode = "payment",
            SuccessUrl = request.SuccessUrl,
            CancelUrl = request.CancelUrl,
        };
        logger.LogInformation($"Stripe session initiated from host {Request.Host}");
        var sessionService = new SessionService();
        var session = await sessionService.CreateAsync(sessionOptions);

        return Ok(new { url = session.Url });
    }
}

// Models
public class CheckoutRequest
{
    public List<CheckoutItem> Items { get; set; } = new();
    public required string SuccessUrl { get; set; }
    public required string CancelUrl { get; set; }
}

public class CheckoutItem
{
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public long Quantity { get; set; }
}

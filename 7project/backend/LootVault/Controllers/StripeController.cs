using Microsoft.AspNetCore.Mvc;
using Stripe.Checkout;

[Route("api/[controller]")]
[ApiController]
public class StripeController : ControllerBase
{
    [HttpPost("create-checkout-session")]
    public async Task<IActionResult> CreateCheckoutSessionAsync([FromBody] CheckoutRequest request)
    {
        var lineItems = request.Items.Select(item => new SessionLineItemOptions
        {
            PriceData = new SessionLineItemPriceDataOptions
            {
                UnitAmount = (long)(item.UnitPrice * 100),
                Currency = "nok",
                ProductData = new SessionLineItemPriceDataProductDataOptions
                {
                    Name = item.ProductName ?? "Unnamed Product"
                }
            },
            Quantity = item.Quantity
        }).ToList();

        var sessionOptions = new SessionCreateOptions
        {
            LineItems = lineItems,
            Mode = "payment",
            SuccessUrl = $"{Request.Scheme}://{Request.Host}/checkout/success",
            CancelUrl = $"{Request.Scheme}://{Request.Host}/checkout/cancel",
        };

        var sessionService = new SessionService();
        var session = await sessionService.CreateAsync(sessionOptions);

        return Ok(new { sessionId = session.Id });
    }
}

// Models
public class CheckoutRequest
{
    public List<CheckoutItem> Items { get; set; } = new();
}

public class CheckoutItem
{
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public long Quantity { get; set; }
}

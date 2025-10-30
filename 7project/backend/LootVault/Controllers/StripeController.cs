using LootVault.Model;
using LootVault.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stripe.Checkout;
using System.Security.Claims;


namespace LootVault.Controllers;

[Route("api/[controller]")]
[ApiController]
public class StripeController : ControllerBase
{
    private readonly ILogger<StripeController> _logger;
    private readonly IOrderService _orderService;

    public StripeController(ILogger<StripeController> logger, IOrderService orderService)
    {
        _logger = logger;
        _orderService = orderService;
    }

    /// <summary>
    /// Creates a Stripe checkout session for the current user's cart.
    /// Updates the order with shipping information and returns the Stripe session URL.
    /// Requires authorization.
    /// </summary>
    [Authorize]
    [HttpPost("create-checkout-session")]
    public async Task<IActionResult> CreateCheckoutSessionAsync([FromBody] CheckoutRequest request)
    {
        // Get current user ID from claims
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        // Fetch user's cart-like order
        var orders = await _orderService.GetOrdersByUser(userId);
        var cartOrder = orders.FirstOrDefault(o => o.Status == OrderStatus.CartLike);
        if (cartOrder == null)
            return BadRequest("No active cart found.");

        // Update shipping details on the order
        cartOrder.ShippingName = request.ShippingName;
        cartOrder.ShippingStreet = request.ShippingStreet;
        cartOrder.ShippingHouseNumber = request.ShippingHouseNumber;
        cartOrder.ShippingLetter = request.ShippingLetter ?? string.Empty;
        cartOrder.ShippingRegion = request.ShippingRegion;
        cartOrder.ShippingCountry = request.ShippingCountry;

        await _orderService.UpdateOrder(cartOrder);

        // Convert frontend items to Stripe line items
        var lineItems = request.Items.Select(item => new SessionLineItemOptions
        {
            PriceData = new SessionLineItemPriceDataOptions
            {
                UnitAmount = (long)(item.UnitPrice * 100), // Stripe expects cents
                Currency = "nok",
                ProductData = new SessionLineItemPriceDataProductDataOptions
                {
                    Name = item.ProductName ?? "Unnamed Product",
                    Description = "Product at LootVault" // TODO: replace with actual description
                }
            },
            Quantity = item.Quantity
        }).ToList();

        var sessionOptions = new SessionCreateOptions
        {
            PaymentMethodTypes = new List<string> { "card" },
            LineItems = lineItems,
            Mode = "payment",
            SuccessUrl = request.SuccessUrl,
            CancelUrl = request.CancelUrl,
            Metadata = new Dictionary<string, string>
            {
                { "Name", request.ShippingName },
                { "Street", request.ShippingStreet },
                { "HouseNumber", request.ShippingHouseNumber },
                { "Letter", request.ShippingLetter ?? string.Empty },
                { "Region", request.ShippingRegion },
                { "Country", request.ShippingCountry },
                { "OrderId", cartOrder.Id.ToString() } // optional for tracking
            }
        };

        _logger.LogInformation($"Stripe session initiated from host {Request.Host}");
        var sessionService = new SessionService();
        var session = await sessionService.CreateAsync(sessionOptions);

        return Ok(new { url = session.Url });
    }
}

/// <summary>
/// Request body for creating a Stripe checkout session.
/// Includes items and shipping details.
/// </summary>
// Models
public class CheckoutRequest
{
    public List<CheckoutItem> Items { get; set; } = new();
    public required string SuccessUrl { get; set; }
    public required string CancelUrl { get; set; }

    // Shipping details
    public required string ShippingName { get; set; }
    public required string ShippingStreet { get; set; }
    public required string ShippingHouseNumber { get; set; }
    public string? ShippingLetter { get; set; }
    public required string ShippingRegion { get; set; }
    public required string ShippingCountry { get; set; }
}

/// <summary>
/// Represents a single item in a Stripe checkout session.
/// </summary>
public class CheckoutItem
{
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public long Quantity { get; set; }
}

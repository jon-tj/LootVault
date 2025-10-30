
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using LootVault.Services;
using Microsoft.AspNetCore.Authorization;
using LootVault.Model;

namespace LootVault.Controllers;

/// <summary>
/// Response object for fetching a user's cart.
/// </summary>
public record GetCartResponse
{
    public required Order Cart { get; set; }
    public bool CreatedByRequest { get; set; }
}

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IOrderService _orderService;

    public UserController(IUserService userService, IOrderService orderService)
    {
        _userService = userService;
        _orderService = orderService;
    }
    private string ObfuscateOrderId(int orderId)
    {
        // Generate a hash from the string
        int hash = ("lootvault" + orderId).GetHashCode();

        // Convert to unsigned to avoid negative values
        uint unsignedHash = unchecked((uint)hash);

        // Convert to 8-character hex string
        string hex = unsignedHash.ToString("X8"); // e.g., "1A2B3C4D"

        // Insert a dash in the middle
        string result = hex.Substring(0, 4) + "-" + hex.Substring(4, 4);

        return result; // e.g., "1A2B-3C4D"
    }

    /// <summary>
    /// Retrieves all completed orders for the current user.
    /// </summary>
    [Authorize]
    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        // Try to get the user ID from claims
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var res = await _userService.GetUserById(userId);

        if (res == null)
            return NotFound("User not found.");

        var orders = await _orderService.GetOrdersByUser(userId);
        return Ok(
            orders
            .Where(o => o.Status != OrderStatus.CartLike)
            .Select(o => new OrderDto()
            {
                Id = ObfuscateOrderId(o.Id),
                TotalAmount = o.Lines.Sum(l => l.Quantity * l.UnitPrice),
                OrderReceivedTime = o.ReceivedAt ?? o.CreatedAt,
                Status = o.Status,
                Lines = o.Lines.Select(l => new OrderLineDto()
                {
                    ProductName = l.ProductName,
                    Quantity = l.Quantity
                }).ToArray()
            }));
    }

    /// <summary>
    /// Retrieves a single order by obfuscated ID.
    /// </summary>
    [Authorize]
    [HttpGet("order/{id}")]
    public async Task<IActionResult> GetOrderById([FromRoute] string id)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var user = await _userService.GetUserById(userId);
        if (user == null)
            return NotFound("User not found.");

        var orders = await _orderService.GetOrdersByUser(userId);
        var order = orders.FirstOrDefault(o => ObfuscateOrderId(o.Id).Equals(id, StringComparison.OrdinalIgnoreCase));

        if (order == null)
            return NotFound("Order not found.");

        var orderDto = new OrderDto()
        {
            Id = ObfuscateOrderId(order.Id),
            TotalAmount = order.Lines.Sum(l => l.Quantity * l.UnitPrice),
            OrderReceivedTime = order.ReceivedAt ?? order.CreatedAt,
            Status = order.Status,
            Lines = order.Lines.Select(l => new OrderLineDto()
            {
                ProductName = l.ProductName,
                Quantity = l.Quantity
            }).ToArray()
        };

        return Ok(orderDto);
    }

    /// <summary>
    /// Retrieves the current user's cart.
    /// If no cart exists, a new one will be created.
    /// </summary>
    [Authorize]
    [HttpGet("cart")]
    public async Task<IActionResult> GetCart()
    {
        // Try to get the user ID from claims
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var res = await _userService.GetUserById(userId);

        if (res == null)
            return NotFound("User not found.");

        var cart = res.Cart;
        var createdByRequest = false;

        if ((cart is null) || (cart.Status != OrderStatus.CartLike))
        {
            cart = await _orderService.CreateCart(userId);
            createdByRequest = true;
        }

        var response = new GetCartResponse()
        {
            Cart = cart!,
            CreatedByRequest = createdByRequest
        };

        return Ok(response);
    }

    /// <summary>
    /// Adds a product to the user's cart.
    /// </summary>
    [Authorize]
    [HttpPost("cart/add/{productName}")]
    public async Task<IActionResult> AddToCart([FromRoute] string productName)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var res = await _userService.GetUserById(userId);
        if (res == null)
            return NotFound("User not found.");

        if (res.Cart is null || res.Cart.Status != OrderStatus.CartLike)
            await _orderService.CreateCart(userId);

        if (res.CartId == null)
            return BadRequest("Cart ID is null.");

        await _orderService.AddToCart(res.CartId.Value, productName);
        return Ok("Product added to cart.");
    }

    /// <summary>
    /// Updates the quantity of a product in the cart.
    /// </summary>
    [Authorize]
    [HttpPost("cart/updateAmount")]
    public async Task<IActionResult> UpdateAmount([FromBody] UpdateAmountRequest request)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var res = await _userService.GetUserById(userId);
        if (res == null)
            return NotFound("User not found.");

        if (res.Cart is null)
            return BadRequest("Cart not found");

        var updatedAmount = await _orderService.UpdateCartLine(res.Cart.Id, request.OrderLineId, request.DeltaQuantity);

        // if (!updatedAmount.isSuccess)
        //     return BadRequest("Quantity failed to update");

        return Ok(new UpdateAmountResponse() { Quantity = updatedAmount });
    }

    /// <summary>
    /// Marks the current user's cart as payment pending.
    /// </summary>
    [Authorize]
    [HttpPost("cart/markPending")]
    public async Task<IActionResult> MarkPending()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User ID not found in token.");

        var res = await _userService.GetUserById(userId);
        if (res == null)
            return NotFound("User not found.");

        if (res.Cart is null)
            return BadRequest("Cart not found");

        var wasUpdateSuccessful = await _orderService.ChangeStatus(res.Cart.Id, OrderStatus.PaymentPending, OrderStatus.CartLike);
        if (!wasUpdateSuccessful)
            return BadRequest("User cart could not be set to payment pending");

        return Ok();
    }
}

/// <summary>
/// Represents a user-facing order.
/// </summary>
public record OrderDto
{
    public string Id { get; set; } = string.Empty;
    public DateTime OrderReceivedTime { get; set; }
    public OrderStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public string UserId { get; set; } = default!;
    public OrderLineDto[] Lines { get; set; } = [];
}

/// <summary>
/// Represents a line item in an order.
/// </summary>
public record OrderLineDto
{
    public int Quantity { get; set; } = 0;
    public string ProductName { get; set; } = string.Empty;
}

/// <summary>
/// Response returned after updating a cart line's quantity.
/// </summary>
public record UpdateAmountResponse
{
    public required int Quantity { get; set; }
}

/// <summary>
/// Request to update a line's quantity in the cart.
/// </summary>
public record UpdateAmountRequest
{
    public int OrderLineId { get; set; }
    public int DeltaQuantity { get; set; }
}
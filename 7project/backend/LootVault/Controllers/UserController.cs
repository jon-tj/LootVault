
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using LootVault.Services;
using Microsoft.AspNetCore.Authorization;
using LootVault.Model;

namespace LootVault.Controllers;

public record GetCartResponse
{
    public required Order Cart { get; set; }
    public bool CreatedByRequest { get; set; }
}

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly UserService _userService;
    private readonly OrderService _orderService;

    public UserController(UserService userService, OrderService orderService)
    {
        _userService = userService;
        _orderService = orderService;
    }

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

        if (cart is null)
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

        if (res.Cart is null)
            await _orderService.CreateCart(userId);

        if (res.CartId == null)
            return BadRequest("Cart ID is null.");

        await _orderService.AddToCart(res.CartId.Value, productName);
        return Ok("Product added to cart.");
    }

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
}
public record UpdateAmountResponse
{
    public required int Quantity { get; set; }
}
public record UpdateAmountRequest
{
    public int OrderLineId { get; set; }
    public int DeltaQuantity { get; set; }
}
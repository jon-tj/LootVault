using LootVault.Services;
using LootVault.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace LootVault.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewsController(ReviewService reviews) : ControllerBase
{
    [HttpGet("products/{productId}")]
    public async Task<IActionResult> GetByProductId([FromRoute] int productId)
    {
        return Ok(await reviews.GetReviewsForProductAsync(productId));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Get([FromQuery] int id)
    {
        return Ok(await reviews.GetReviewByIdAsync(id));
    }

    [Authorize]
    [HttpPost("{id}/like")]
    public async Task<IActionResult> Like([FromQuery] int id)
    {
        int newAmount = await reviews.ChangeLikesAmount(id, 1);
        return Ok(newAmount);
    }

    [Authorize]
    [HttpPost("{id}/unlike")]
    public async Task<IActionResult> UnLike([FromQuery] int id)
    {
        int newAmount = await reviews.ChangeLikesAmount(id, -1);
        return Ok(newAmount);
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create([FromBody] CreateReviewRequest request)
    {
        var author = User.FindFirstValue(ClaimTypes.Email)!.Split("@")[0];
        var authorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        if (request.Rating < 1 || request.Rating > 5)
            return BadRequest("Rating must be a number between 1 and 5");

        var review = new ProductReview
        {
            Body = request.Body,
            Rating = request.Rating,
            Author = author,
            AuthorId = authorId,
            ProductId = request.ProductId
        };
        var created = await reviews.CreateReviewAsync(review);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await reviews.DeleteReviewAsync(id);
        if (!deleted) return NotFound();
        return NoContent();
    }
}
public class CreateReviewRequest
{
    public required string Body { get; set; }
    public required int Rating { get; set; }
    public required int ProductId { get; set; }
}
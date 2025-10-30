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
    /// <summary>
    /// Manages product reviews including creation, retrieval, likes, and deletion.
    /// </summary>
    [HttpGet("products/{productId}")]
    public async Task<IActionResult> GetByProductId([FromRoute] int productId)
    {
        return Ok(await reviews.GetReviewsForProductAsync(productId));
    }

    // GET /api/reviews/products/{productId}
    /// <summary>
    /// Retrieves all reviews for a given product ID.
    /// </summary>
    /// <param name="productId">The ID of the product.</param>
    [HttpGet("{id}")]
    public async Task<IActionResult> Get([FromQuery] int id)
    {
        return Ok(await reviews.GetReviewByIdAsync(id));
    }

    // POST /api/reviews/{id}/like
    /// <summary>
    /// Likes a review. Increments the like count by 1. Requires authentication.
    /// </summary>
    /// <param name="id">The ID of the review.</param>
    [Authorize]
    [HttpPost("{id}/like")]
    public async Task<IActionResult> Like([FromQuery] int id)
    {
        int newAmount = await reviews.ChangeLikesAmount(id, 1);
        return Ok(newAmount);
    }

    // POST /api/reviews/{id}/unlike
    /// <summary>
    /// Unlikes a review. Decrements the like count by 1. Requires authentication.
    /// </summary>
    /// <param name="id">The ID of the review.</param>
    [Authorize]
    [HttpPost("{id}/unlike")]
    public async Task<IActionResult> UnLike([FromQuery] int id)
    {
        int newAmount = await reviews.ChangeLikesAmount(id, -1);
        return Ok(newAmount);
    }

    // POST /api/reviews
    /// <summary>
    /// Creates a new review for a product. Requires authentication.
    /// </summary>
    /// <param name="request">The review request containing body, rating, and product ID.</param>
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

    // DELETE /api/reviews/{id}
    /// <summary>
    /// Deletes a review by ID.
    /// </summary>
    /// <param name="id">The ID of the review to delete.</param>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await reviews.DeleteReviewAsync(id);
        if (!deleted) return NotFound();
        return NoContent();
    }
}

/// <summary>
/// Represents a request to create a product review.
/// </summary>
public class CreateReviewRequest
{
    public required string Body { get; set; }
    public required int Rating { get; set; }
    public required int ProductId { get; set; }
}
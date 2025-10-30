using LootVault.Model;
using LootVault.Data;
using Microsoft.EntityFrameworkCore;

namespace LootVault.Services;

public class ReviewService(LootContext context) : IReviewService
{
    public async Task<ProductReview> CreateReviewAsync(ProductReview review)
    {
        context.ProductReviews.Add(review);
        await context.SaveChangesAsync();
        return review;
    }

    public async Task<List<ProductReview>> GetReviewsForProductAsync(int productId)
    {
        return await context.ProductReviews.Where(r => r.ProductId == productId).ToListAsync();
    }

    public async Task<ProductReview?> GetReviewByIdAsync(int id)
    {
        return await context.ProductReviews.FindAsync(id);
    }
    public async Task<int> ChangeLikesAmount(int id, int delta = 1)
    {
        var r = context.ProductReviews.Find(id);
        if (r is null) return -1;
        r.Likes += delta;
        await context.SaveChangesAsync();
        return r.Likes;
    }
    public async Task<int> ChangeDislikesAmount(int id, int delta = 1)
    {
        var r = context.ProductReviews.Find(id);
        if (r is null) return -1;
        r.Dislikes += delta;
        await context.SaveChangesAsync();
        return r.Dislikes;
    }

    public async Task<bool> DeleteReviewAsync(int id)
    {
        var review = await context.ProductReviews.FindAsync(id);
        if (review == null) return false;

        context.ProductReviews.Remove(review);
        await context.SaveChangesAsync();
        return true;
    }
}
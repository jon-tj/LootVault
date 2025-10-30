using LootVault.Model;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace LootVault.Services;
public interface IReviewService
{
    Task<ProductReview> CreateReviewAsync(ProductReview review);
    Task<List<ProductReview>> GetReviewsForProductAsync(int productId);
    Task<ProductReview?> GetReviewByIdAsync(int id);
    Task<int> ChangeLikesAmount(int id, int delta = 1);
    Task<int> ChangeDislikesAmount(int id, int delta = 1);
    Task<bool> DeleteReviewAsync(int id);
}

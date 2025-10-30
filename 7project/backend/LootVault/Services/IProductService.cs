using LootVault.Model;
using Microsoft.AspNetCore.Http;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace LootVault.Services;
public interface IProductService
{
    Task<Product> CreateProductAsync(Product product, IFormFile? file);

    // READ ALL with optional filters
    IEnumerable<ProductDto> GetProducts(string? category = null, string? name = null, SearchMatchRequirement matchRequirement = SearchMatchRequirement.All);

    Task<Product?> GetProductByIdAsync(int id);

    Task<bool> UpdateProductAsync(Product product, IFormFile? file);

    Task<bool> DeleteProductAsync(int id);

    List<ProductCategoryDto> GetCategories();
}

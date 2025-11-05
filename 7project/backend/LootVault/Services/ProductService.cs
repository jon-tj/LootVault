using LootVault.Model;
using LootVault.Data;
using System.Security.Cryptography;

namespace LootVault.Services;

public class ProductService : IProductService
{
    private readonly LootContext _context;
    private readonly ILogger<ProductService> _logger;

    IEntitySearchAlgorithm<Product> productSearch;

    // Predefined categories with icons
    private static readonly List<ProductCategoryDto> Categories = new()
    {
        new ProductCategoryDto("Games", "🎮"),
        new ProductCategoryDto("Accessories", "🧢"),
        new ProductCategoryDto("Consoles", "🕹️"),
        new ProductCategoryDto("Merch", "👕"),
        new ProductCategoryDto("Buffs", "⚡"),
        new ProductCategoryDto("Unknown", "❓")
    };

    public ProductService(LootContext context, ILogger<ProductService> logger, IEntitySearchAlgorithm<Product> productSearch)
    {
        _context = context;
        _logger = logger;
        this.productSearch = productSearch;
    }

    // CREATE
    public async Task<Product> CreateProductAsync(Product product, IFormFile? file)
    {
        if (file != null)
        {
            product.ImageUrl = await SaveImageIfNewAsync(file);
        }
        else if (!string.IsNullOrWhiteSpace(product.ImageUrl))
        {
            _logger.LogInformation("Reusing existing image {@ImageUrl} for new product.", product.ImageUrl);
        }

        _context.Products.Add(product);
        await _context.SaveChangesAsync();
        return product;
    }

    // READ ALL with optional filters
    public IEnumerable<ProductDto> GetProducts(string? category = null, string? name = null, SearchMatchRequirement matchRequirement = SearchMatchRequirement.All)
    {
        return productSearch.Search(_context.Products.AsQueryable(), name ?? "", category ?? "", matchRequirement)
            .Select(p => new ProductDto
            {
                Name = p.Name,
                Id = p.Id,
                Price = p.Price,
                DiscountedPrice = p.CampaignPrice,
                Category = p.Category,
                Description = p.Description,
                ImageUrl = p.ImageUrl
            });
    }

    // READ BY ID
    public async Task<Product?> GetProductByIdAsync(int id)
    {
        return await _context.Products.FindAsync(id);
    }

    // UPDATE
    public async Task<bool> UpdateProductAsync(Product product, IFormFile? file)
    {
        var existingProduct = await _context.Products.FindAsync(product.Id);
        if (existingProduct == null) return false;

        existingProduct.Name = product.Name;
        existingProduct.Description = product.Description;
        existingProduct.Price = product.Price;
        existingProduct.Category = product.Category;

        if (file is not null)
        {
            existingProduct.ImageUrl = await SaveImageIfNewAsync(file);
        }
        else if (!string.IsNullOrWhiteSpace(product.ImageUrl))
        {
            existingProduct.ImageUrl = product.ImageUrl;
            _logger.LogInformation("Updated product {@Id} to reuse existing image {@ImageUrl}.", product.Id, product.ImageUrl);
        }

        await _context.SaveChangesAsync();
        return true;
    }

    // DELETE
    public async Task<bool> DeleteProductAsync(int id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) return false;

        _context.Products.Remove(product);
        await _context.SaveChangesAsync();
        return true;
    }

    // GET CATEGORIES
    public List<ProductCategoryDto> GetCategories()
    {
        return Categories;
    }

    // method to save image if new and return the image URL (hash-based)
    private async Task<string> SaveImageIfNewAsync(IFormFile file)
    {
        var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "CardImages", "Compiled");
        Directory.CreateDirectory(uploadsFolder);

        await using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        ms.Position = 0;

        using var sha = SHA256.Create();
        var hashBytes = sha.ComputeHash(ms);
        var hash = BitConverter.ToString(hashBytes).Replace("-", "").ToLowerInvariant();

        var ext = Path.GetExtension(file.FileName);
        var fileName = $"{hash}{ext}";
        var filePath = Path.Combine(uploadsFolder, fileName);

        if (!File.Exists(filePath))
        {
            ms.Position = 0;
            await using var fs = new FileStream(filePath, FileMode.CreateNew);
            await ms.CopyToAsync(fs);
            _logger.LogInformation("Saved new image {FilePath} for hash {Hash}", filePath, hash);
        }
        else
        {
            _logger.LogInformation("Reusing existing image file {FilePath} for hash {Hash}", filePath, hash);
        }

        return Path.GetFileNameWithoutExtension(fileName);
    }
}

// DTOs
public record ProductDto
{
    public string Name { get; init; } = "";
    public int Id { get; init; }
    public decimal Price { get; init; }
    public decimal? DiscountedPrice { get; init; } = null;
    public ProductCategory Category { get; init; }
    public string Description { get; init; } = "";
    public string ImageUrl { get; init; } = "";
}

public record ProductCategoryDto(string Name, string Icon);

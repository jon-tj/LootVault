using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using LootVault.Data;
using Microsoft.Extensions.Logging;

namespace LootVault.Services;

public class ProductService
{
    private readonly LootContext _context;
    private readonly ILogger<ProductService> _logger;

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

    public ProductService(LootContext context,  ILogger<ProductService> logger)
    {
        _context = context;
        _logger = logger;
    }

    // CREATE
    public async Task<Product> CreateProductAsync(Product product, IFormFile? file)
    {
        if (file != null)
        {
            _logger.LogInformation("Test");

            var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "CardImages","Compiled");
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var filePath = Path.Combine(uploadsFolder, fileName);
            
            _logger.LogInformation("Saving uploaded image to: {FilePath}", filePath);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            product.ImageUrl = Path.GetFileNameWithoutExtension(fileName);
        }

        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        return product;
    }


    // READ ALL with optional filters
    public IEnumerable<ProductDto> GetProducts(string? category = null, string? name = null)
    {
        var query = _context.Products.AsQueryable();

        if (!string.IsNullOrEmpty(category))
        {
            category = category.ToLower();
            query = query.Where(p => p.Category.ToString().ToLower() == category);
        }

        if (!string.IsNullOrEmpty(name))
        {
            var normalizedName = name.Replace(" ", "-").ToLower();
            query = query.Where(p => p.Name.Replace(" ", "-").ToLower() == normalizedName);
        }

        return query
            .Select(p => new ProductDto
            {
                Name = p.Name,
                Id = p.Id,
                Price = p.Price,
                Category = p.Category,
                Description = p.Description,
                ImageUrl = p.ImageUrl
            })
            .AsEnumerable();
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
        existingProduct.ImageUrl = product.ImageUrl;

        if (file != null)
        {
            var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "CardImages","Compiled");
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            existingProduct.ImageUrl = Path.GetFileNameWithoutExtension(fileName);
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
}

// DTOs
public record ProductDto
{
    public string Name { get; init; } = "";
    public int Id { get; init; }
    public decimal Price { get; init; }
    public ProductCategory Category { get; init; }
    public string Description { get; init; } = "";
    public string ImageUrl { get; init; } = "";
}

public record ProductCategoryDto(string Name, string Icon);

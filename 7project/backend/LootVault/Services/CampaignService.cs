using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using LootVault.Data;

namespace LootVault.Services;

public class CampaignService
{
    private readonly LootContext _context;
    private readonly IEntitySearchAlgorithm<Campaign> campaignSearch;

    public CampaignService(LootContext context, IEntitySearchAlgorithm<Campaign> campaignSearch)
    {
        _context = context;
        this.campaignSearch = campaignSearch;
    }

    // CREATE
    public async Task<Campaign> CreateCampaignAsync(Campaign campaign)
    {
        _context.Campaigns.Add(campaign);
        await _context.SaveChangesAsync();
        return campaign;
    }

    // READ ALL with optional filters
    public IEnumerable<CampaignDto> GetCampaigns(string? category = null, string? name = null)
    {
        var now = DateTime.UtcNow;

        var valid = _context.Campaigns
            .Include(c => c.Product)
            .Where(c => c.ValidFrom <= now && c.ValidUntil >= now);

        return campaignSearch
            .Search(valid.AsEnumerable(), name ?? "", category ?? "")
            .Select(p => new CampaignDto
            {
                Name = p.Product!.Name,
                Id = p.Product.Id,
                OriginalPrice = p.OriginalPrice,
                DiscountedPrice = p.DiscountedPrice,
                Category = p.Product.Category,
                Description = p.Product.Description,
                ImageUrl = p.Product.ImageUrl
            })
            .AsEnumerable();
    }

    // READ BY ID
    public async Task<Campaign?> GetCampaignByIdAsync(int id)
    {
        return await _context.Campaigns.FindAsync(id);
    }

    // UPDATE
    public async Task<bool> UpdateCampaignAsync(CampaignDto campaign)
    {
        var existingCampaign = await _context.Campaigns.FindAsync(campaign.Id);
        if (existingCampaign == null) return false;

        existingCampaign.DiscountedPrice = campaign.DiscountedPrice; // Only field we can set really

        await _context.SaveChangesAsync();
        return true;
    }

    // DELETE
    public async Task<bool> DeleteCampaignAsync(int id)
    {
        var campaign = await _context.Campaigns.FindAsync(id);
        if (campaign == null) return false;

        _context.Campaigns.Remove(campaign);
        await _context.SaveChangesAsync();
        return true;
    }

    // Admin related methods
    public async Task<IEnumerable<CampaignAdminDto>> GetAllCampaignsForAdminAsync(string? name = null, string? category = null)
    {
        var query = await _context.Campaigns
            .Include(c => c.Product)
            .ToListAsync();

        var matches = campaignSearch.Search(query.AsEnumerable(), name ?? "", category ?? "");

        var dtos = matches.Select(c => new CampaignAdminDto
        {
            Id = c.Id,
            ProductId = c.ProductId,
            ProductName = c.Product?.Name ?? "",
            ImageUrl = c.Product?.ImageUrl,
            Category = c.Product?.Category.ToString() ?? "",
            Description = c.Product?.Description ?? "",
            OriginalPrice = c.OriginalPrice,
            DiscountedPrice = c.DiscountedPrice,
            ValidFrom = c.ValidFrom,
            ValidUntil = c.ValidUntil,
            IsExpired = c.isExpired
        });

        return dtos;
    }

    public async Task<CampaignAdminDto> CreateCampaignAsync(CreateCampaignRequest req)
    {
        if (req.ValidFrom > req.ValidUntil)
            throw new ArgumentException("ValidFrom must be before or equal to ValidUntil");

        var product = await _context.Products.FindAsync(req.ProductId)
                      ?? throw new KeyNotFoundException($"Product with id {req.ProductId} not found.");

        var overlaps = await _context.Campaigns
            .Where(c => c.ProductId == req.ProductId)
            .AnyAsync(c => req.ValidFrom <= c.ValidUntil && c.ValidFrom <= req.ValidUntil);

        if (overlaps)
            throw new InvalidOperationException(
                "Another campaign for this product overlaps the selected dates. " +
                "Adjust ValidFrom/ValidUntil or end the existing campaign first.");

        var campaign = new Campaign
        {
            ProductId = req.ProductId,
            Product = product,
            OriginalPrice = req.OriginalPrice,
            DiscountedPrice = req.DiscountedPrice,
            ValidFrom = req.ValidFrom,
            ValidUntil = req.ValidUntil,
        };

        _context.Campaigns.Add(campaign);
        await _context.SaveChangesAsync();

        return new CampaignAdminDto
        {
            Id = campaign.Id,
            ProductId = campaign.ProductId,
            ProductName = product.Name,
            ImageUrl = product.ImageUrl,
            Category = product.Category.ToString(),
            Description = product.Description ?? "",
            OriginalPrice = campaign.OriginalPrice,
            DiscountedPrice = campaign.DiscountedPrice,
            ValidFrom = campaign.ValidFrom,
            ValidUntil = campaign.ValidUntil,
            IsExpired = campaign.isExpired
        };
    }

}

// DTOs
public record CampaignDto
{
    public string Name { get; init; } = "";
    public int Id { get; init; }
    public ProductCategory Category { get; init; }
    public string Description { get; init; } = "";
    public string ImageUrl { get; init; } = "";
    public decimal OriginalPrice { get; init; }
    public decimal DiscountedPrice { get; set; }
}

public record CampaignAdminDto
{
    public int Id { get; init; }
    public int ProductId { get; init; }
    public string ProductName { get; init; } = "";
    public string? ImageUrl { get; init; }
    public string Category { get; init; } = "";
    public string Description { get; init; } = "";
    public decimal OriginalPrice { get; init; }
    public decimal DiscountedPrice { get; init; }
    public DateTime ValidFrom { get; init; }
    public DateTime ValidUntil { get; init; }
    public bool IsExpired { get; init; }
}

public record CreateCampaignRequest
{
    public int ProductId { get; init; }
    public decimal OriginalPrice { get; init; }
    public decimal DiscountedPrice { get; init; }
    public DateTime ValidFrom { get; init; }
    public DateTime ValidUntil { get; init; }
}
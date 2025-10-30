using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using LootVault.Data;

namespace LootVault.Services;

public class CampaignService : ICampaignService
{
    private readonly LootContext _context;
    private readonly IEntitySearchAlgorithm<Campaign> campaignSearch;

    public CampaignService(LootContext context, IEntitySearchAlgorithm<Campaign> campaignSearch)
    {
        _context = context;
        this.campaignSearch = campaignSearch;
    }

    private static decimal ComputeDiscounted(decimal basePrice, DiscountMethod method, decimal value) => method switch
    {
        DiscountMethod.Percent => Math.Max(0, basePrice * (1 - (value / 100m))),
        DiscountMethod.Amount => Math.Max(0, basePrice - value),
        DiscountMethod.FixedPrice => Math.Max(0, value),
        _ => basePrice
    };

    public Task RecomputeNowAsync(int productId) => RecomputeProductDisplayPriceAsync(productId, DateTime.UtcNow);

    public async Task RecomputeAllProductsNowAsync()
    {
        var now = DateTime.UtcNow;
        var ids = await _context.Products.Select(p => p.Id).ToListAsync();
        foreach (var id in ids)
            await RecomputeProductDisplayPriceAsync(id, now);
    }

    private async Task RecomputeProductDisplayPriceAsync(int productId, DateTime nowUtc)
    {
        var product = await _context.Products.FindAsync(productId);
        if (product is null) return;

        var active = await _context.Campaigns
            .Where(c => c.ProductId == productId && c.ValidFrom <= nowUtc && c.ValidUntil >= nowUtc)
            .FirstOrDefaultAsync();

        if (active is null)
        {
            product.CampaignPrice = null;
            product.CampaignId = null;
            product.CampaignEndsAt = null;
        }
        else
        {
            var discounted = ComputeDiscounted(product.Price, active.Method, active.Value);
            product.CampaignPrice = discounted;
            product.CampaignId = active.Id;
            product.CampaignEndsAt = active.ValidUntil;
        }

        await _context.SaveChangesAsync();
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
            .Select(c => new CampaignDto
            {
                Name = c.Product!.Name,
                Id = c.Product.Id,
                Category = c.Product.Category,
                Description = c.Product.Description,
                ImageUrl = c.Product.ImageUrl,
                Method = c.Method,
                Value = c.Value,
                ValidFrom = c.ValidFrom,
                ValidUntil = c.ValidUntil
            })
            .AsEnumerable();
    }

    // READ BY ID
    public async Task<Campaign?> GetCampaignByIdAsync(int id)
    {
        return await _context.Campaigns.FindAsync(id);
    }

    public async Task<CampaignAdminDto?> GetCampaignByIdForAdminAsync(int id)
    {
        var c = await _context.Campaigns.Include(x => x.Product).FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return null;

        return new CampaignAdminDto
        {
            Id = c.Id,
            ProductId = c.ProductId,
            ProductName = c.Product?.Name ?? "",
            ImageUrl = c.Product?.ImageUrl,
            Category = c.Product?.Category.ToString() ?? "",
            Description = c.Product?.Description ?? "",
            Method = c.Method,
            Value = c.Value,
            ValidFrom = c.ValidFrom,
            ValidUntil = c.ValidUntil,
            IsExpired = c.IsExpired
        };
    }

    // UPDATE
    public async Task<bool> UpdateCampaignAsync(CampaignAdminDto dto)
    {
        var existing = await _context.Campaigns.FindAsync(dto.Id);
        if (existing is null) return false;

        if (dto.ValidFrom > dto.ValidUntil)
            throw new ArgumentException("ValidFrom must be before or equal to ValidUntil");
        if (dto.Value <= 0)
            throw new ArgumentException("Value must be > 0");

        // Check overlap excluding this campaign
        var overlaps = await _context.Campaigns
            .Where(c => c.ProductId == existing.ProductId && c.Id != existing.Id)
            .AnyAsync(c => dto.ValidFrom <= c.ValidUntil && c.ValidFrom <= dto.ValidUntil);
        if (overlaps)
            throw new InvalidOperationException("Another campaign overlaps these dates.");

        existing.Method = dto.Method;
        existing.Value = dto.Value;
        existing.ValidFrom = dto.ValidFrom;
        existing.ValidUntil = dto.ValidUntil;

        await _context.SaveChangesAsync();

        await RecomputeProductDisplayPriceAsync(existing.ProductId, DateTime.UtcNow);
        return true;
    }

    // DELETE
    public async Task<bool> DeleteCampaignAsync(int id)
    {
        var campaign = await _context.Campaigns.FindAsync(id);
        if (campaign == null) return false;

        var productId = campaign.ProductId;

        _context.Campaigns.Remove(campaign);
        await _context.SaveChangesAsync();

        await RecomputeProductDisplayPriceAsync(productId, DateTime.UtcNow);
        return true;
    }

    // Admin related methods
    public async Task<IEnumerable<CampaignAdminDto>> GetAllCampaignsForAdminAsync(string? name = null, string? category = null)
    {
        var query = await _context.Campaigns.Include(c => c.Product).ToListAsync();
        var matches = campaignSearch.Search(query.AsEnumerable(), name ?? "", category ?? "");

        return matches.Select(c => new CampaignAdminDto
        {
            Id = c.Id,
            ProductId = c.ProductId,
            ProductName = c.Product?.Name ?? "",
            ImageUrl = c.Product?.ImageUrl,
            Category = c.Product?.Category.ToString() ?? "",
            Description = c.Product?.Description ?? "",
            Method = c.Method,
            Value = c.Value,
            ValidFrom = c.ValidFrom,
            ValidUntil = c.ValidUntil,
            IsExpired = c.IsExpired
        });
    }

    public async Task<CampaignAdminDto> CreateCampaignAsync(CreateCampaignRequest req)
    {
        if (req.ValidFrom > req.ValidUntil)
            throw new ArgumentException("ValidFrom must be before or equal to ValidUntil");
        if (req.Value <= 0)
            throw new ArgumentException("Value must be > 0");

        var product = await _context.Products.FindAsync(req.ProductId)
                      ?? throw new KeyNotFoundException($"Product with id {req.ProductId} not found.");

        // No overlaps allowed for this product
        var overlaps = await _context.Campaigns
            .Where(c => c.ProductId == req.ProductId)
            .AnyAsync(c => req.ValidFrom <= c.ValidUntil && c.ValidFrom <= req.ValidUntil);

        if (overlaps)
            throw new InvalidOperationException(
                "Another campaign for this product overlaps the selected dates. Adjust ValidFrom/ValidUntil."
            );

        var campaign = new Campaign
        {
            ProductId = req.ProductId,
            Product = product,
            Method = req.Method,
            Value = req.Value,
            ValidFrom = req.ValidFrom,
            ValidUntil = req.ValidUntil,
        };

        _context.Campaigns.Add(campaign);
        await _context.SaveChangesAsync();

        var now = DateTime.UtcNow;
        await RecomputeProductDisplayPriceAsync(product.Id, now);

        return new CampaignAdminDto
        {
            Id = campaign.Id,
            ProductId = campaign.ProductId,
            ProductName = product.Name,
            ImageUrl = product.ImageUrl,
            Category = product.Category.ToString(),
            Description = product.Description ?? "",
            Method = campaign.Method,
            Value = campaign.Value,
            ValidFrom = campaign.ValidFrom,
            ValidUntil = campaign.ValidUntil,
            IsExpired = campaign.IsExpired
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
    public DiscountMethod Method { get; init; }
    public decimal Value { get; init; }
    public DateTime ValidFrom { get; init; }
    public DateTime ValidUntil { get; init; }
    // public decimal OriginalPrice { get; init; }
    // public decimal DiscountedPrice { get; set; }
}

public record CampaignAdminDto
{
    public int Id { get; init; }
    public int ProductId { get; init; }
    public string ProductName { get; init; } = "";
    public string? ImageUrl { get; init; }
    public string Category { get; init; } = "";
    public string Description { get; init; } = "";
    public DiscountMethod Method { get; init; }
    public decimal Value { get; init; }
    // public decimal OriginalPrice { get; init; }
    // public decimal DiscountedPrice { get; init; }
    public DateTime ValidFrom { get; init; }
    public DateTime ValidUntil { get; init; }
    public bool IsExpired { get; init; }
}

public record CreateCampaignRequest
{
    public int ProductId { get; init; }
    public DiscountMethod Method { get; init; }
    public decimal Value { get; init; }
    // public decimal OriginalPrice { get; init; }
    // public decimal DiscountedPrice { get; init; }
    public DateTime ValidFrom { get; init; }
    public DateTime ValidUntil { get; init; }
}
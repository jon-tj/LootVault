using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using LootVault.Data;

namespace LootVault.Services;

public class CampaignService
{
    private readonly ProductContext _context;

    public CampaignService(ProductContext context)
    {
        _context = context;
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
        var query = _context.Campaigns
            .Include(c => c.Product)
            .AsQueryable();

        if (!string.IsNullOrEmpty(category))
        {
            category = category.ToLower();
            query = query.Where(p => p.Product.Category.ToString().ToLower()==category);
        }

        if (!string.IsNullOrEmpty(name))
        {
            var normalizedName = name.Replace(" ", "-").ToLower();
            query = query.Where(p => p.Product.Name.Replace(" ", "-").ToLower() == normalizedName);
        }

        return query
            .Select(p => new CampaignDto
            {
                Name = p.Product.Name,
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

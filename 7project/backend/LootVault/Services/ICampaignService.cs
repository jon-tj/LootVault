using LootVault.Model;

namespace LootVault.Services;

public interface ICampaignService
{
    Task RecomputeNowAsync(int productId);
    Task RecomputeAllProductsNowAsync();

    Task<Campaign> CreateCampaignAsync(Campaign campaign);
    Task<CampaignAdminDto> CreateCampaignAsync(CreateCampaignRequest req);

    IEnumerable<CampaignDto> GetCampaigns(string? category = null, string? name = null);

    Task<Campaign?> GetCampaignByIdAsync(int id);
    Task<CampaignAdminDto?> GetCampaignByIdForAdminAsync(int id);

    Task<bool> UpdateCampaignAsync(CampaignAdminDto dto);
    Task<bool> DeleteCampaignAsync(int id);

    Task<IEnumerable<CampaignAdminDto>> GetAllCampaignsForAdminAsync(string? name = null, string? category = null);
}

namespace LootVault.Model;

public class Product : BaseEntity, ISearchableEntity
{
    public ProductCategory Category { get; set; } = ProductCategory.Unknown;
    string ISearchableEntity.Category => Category.ToString();
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public string Description { get; set; } = "";
    public string ImageUrl { get; set; } = "";

    // Store campaign data so we don't need to double fetch from database
    public decimal? CampaignPrice { get; set; }
    public int? CampaignId { get; set; }
    public DateTime? CampaignEndsAt { get; set; }
}
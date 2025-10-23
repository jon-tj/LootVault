namespace LootVault.Model;

public class Product : BaseEntity
{
    public ProductCategory Category { get; set; } = ProductCategory.Unknown;
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public string Description { get; set; } = "";
    public string ImageUrl { get; set; } = "";

    // Store campaign data so we don't need to double fetch from database
    public int? CampaignId { get; set; }
    public decimal CampaignPrice { get; set; }
}
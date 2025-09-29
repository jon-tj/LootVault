namespace LootVault.Model;

public class Campaign : BaseEntity
{
    public int ProductId { get; init; }
    public string ProductName { get; init; } = "";
    public decimal OriginalPrice { get; init; }
    public decimal DiscountedPrice { get; init; }
    public ProductCategory Category { get; set; } = ProductCategory.Unknown;
}
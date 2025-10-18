namespace LootVault.Model;

public class Campaign : BaseEntity
{
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public decimal OriginalPrice { get; set; }
    public decimal DiscountedPrice { get; set; }
}
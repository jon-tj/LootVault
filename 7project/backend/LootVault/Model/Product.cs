namespace LootVault.Model;

public class Product : BaseEntity
{
    public ProductCategory Category { get; set; } = ProductCategory.Unknown;
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
}
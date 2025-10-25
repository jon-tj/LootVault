namespace LootVault.Model;

public class Campaign : BaseEntity, ISearchableEntity
{
    public int ProductId { get; set; }
    public required Product Product { get; set; }
    public decimal OriginalPrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public DateTime ValidFrom { get; set; }
    public DateTime ValidUntil { get; set; }
    public string Name => Product.Name;
    public string Category => Product.Category.ToString();
    public bool isExpired => DateTime.UtcNow > ValidUntil;
}
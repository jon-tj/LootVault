namespace LootVault.Model;

public class Campaign : BaseEntity, ISearchableEntity
{
    public int ProductId { get; set; }
    public required Product Product { get; set; }
    // public decimal OriginalPrice { get; set; }
    // public decimal DiscountedPrice { get; set; }

    public DiscountMethod Method { get; set; }
    public decimal Value { get; set; }
    public DateTime ValidFrom { get; set; }
    public DateTime ValidUntil { get; set; }
    public string Name => Product.Name;
    public string Category => Product.Category.ToString();
    public bool IsExpired => DateTime.UtcNow > ValidUntil;
}

public enum DiscountMethod
{
    Percent,    // e.g., product price (%): 20 (20%) -> 16
    Amount,     // e.g., product price (-): 20 (5)  -> 15
    FixedPrice  // e.g., product price (price): 20 (10) -> 10
}
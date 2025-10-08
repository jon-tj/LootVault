namespace LootVault.Model;

public sealed class OrderEmailItem
{
    public string Title { get; init; } = default!;
    public string? ImageUrl { get; init; }
    public decimal? Price { get; init; }
}

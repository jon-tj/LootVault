namespace LootVault.Model;

public class ProductReview : BaseEntity
{
    public int ProductId { get; set; }
    public required string AuthorId { get; set; }
    public required string Author { get; set; }
    public required string Body { get; set; }
    public float Rating { get; set; }
    public int Likes { get; set; } = 0;
    public int Dislikes { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
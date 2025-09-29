namespace LootVault.Model;

public class Order : BaseEntity
{
    public DateTime OrderDate { get; set; }
    public List<OrderLine> OrderLines { get; set; } = new();
}

public class OrderLine : BaseEntity
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
}

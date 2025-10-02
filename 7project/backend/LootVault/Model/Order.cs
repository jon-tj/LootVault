namespace LootVault.Model;

public enum OrderStatus
{
    CartLike, // aka not paid
    PaymentReceived,
    Shipped,
    Complete,
    Broken,
}

// A cart can also be viewed as an unpaid order, so we can skip some complexity by
// reusing the logic for orders as the carts :)
public class Order : BaseEntity
{
    public DateTime OrderDate { get; set; }
    public List<OrderLine> OrderLines { get; set; } = new();
    public OrderStatus Status { get; set; } = OrderStatus.CartLike;
    public string UserId;
}

public class OrderLine : BaseEntity
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
}

namespace LootVault.Model;

public enum OrderStatus
{
    CartLike, // aka not paid
    PaymentReceived,
    PaymentPending,
    Shipped,
    Complete,
    Broken,
}

// A cart can also be viewed as an unpaid order, so we can skip some complexity by
// reusing the logic for orders as the carts :)
public class Order : BaseEntity
{
    public DateTime OrderDate { get; set; }
    public List<OrderLine> OrderLines { get; set; }
    public OrderStatus Status { get; set; }
    public string UserId { get; set; }

    public Order(string userId, OrderStatus status = OrderStatus.PaymentPending)
    {
        OrderDate = DateTime.Now;
        OrderLines = new();
        Status = status;
        UserId = userId;
    }
}

public class OrderLine : BaseEntity
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
}

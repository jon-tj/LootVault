using System.Text.Json.Serialization;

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
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReceivedAt { get; set; } = null;
    public List<OrderLine> Lines { get; set; }
    public OrderStatus Status { get; set; }
    public string UserId { get; set; }

    public string ShippingName { get; set; } = string.Empty;
    public string ShippingStreet { get; set; } = string.Empty;
    public string ShippingHouseNumber { get; set; } = string.Empty;
    public string ShippingLetter { get; set; } = string.Empty;
    public string ShippingRegion { get; set; } = string.Empty;
    public string ShippingCountry { get; set; } = string.Empty;

    public Order(string userId, OrderStatus status = OrderStatus.CartLike)
    {
        CreatedAt = DateTime.UtcNow;
        Lines = new();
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
    public int OrderId { get; set; } // Foreign key
    [JsonIgnore] // <- break the cycle
    public Order Order { get; set; } = null!;
}

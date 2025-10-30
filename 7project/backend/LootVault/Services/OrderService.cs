using Microsoft.AspNetCore.Identity;
using LootVault.Model;
using LootVault.Data;
using Microsoft.EntityFrameworkCore;

namespace LootVault.Services;

public class OrderService : IOrderService
{
    private readonly LootContext _context;
    private ILogger<UserService> _logger;
    private readonly IProductService _productService;

    public OrderService(LootContext context, ILogger<UserService> logger, IProductService productService)
    {
        _logger = logger;
        _context = context;
        _productService = productService;
    }
    public async Task<Order[]> GetOrdersByUser(string userId)
    {
        return await _context.Orders
        .Where(o => o.UserId == userId)
        .Include(o => o.Lines)
        .ToArrayAsync();
    }
    public async Task<int> CreateNewOrder(string userId)
    {
        var o = new Order(userId, OrderStatus.CartLike);
        _context.Orders.Add(o);
        await _context.SaveChangesAsync();
        return o.Id;
    }
    public async Task<Order?> CreateCart(string userId)
    {
        var user = await _context.User.Where(u => u.Id == userId).FirstOrDefaultAsync();
        if (user is null) return null;

        var o = new Order(userId, OrderStatus.CartLike);
        _context.Orders.Add(o);
        await _context.SaveChangesAsync();
        user.Cart = o;
        user.CartId = o.Id;
        await _context.SaveChangesAsync();
        _logger.LogInformation("Created cart for user " + userId + " with id " + o.Id + ". User has now cart id " + user.CartId);
        return o;
    }

    public async Task<Result> AddToCart(int cartId, string productName)
    {
        var cart = await _context.Orders.Where(o => o.Id == cartId).FirstOrDefaultAsync();
        if (cart is null || cart.Status != OrderStatus.CartLike) return Result.Failure("Cart is not open");

        var product = _productService.GetProducts(name: productName).FirstOrDefault();
        if (product is null) return Result.Failure("Product not available");

        // Check if product already exists in cart --> increase quantity
        if (cart.Lines.Any(l => l.ProductId == product.Id))
            cart.Lines.First(l => l.ProductId == product.Id).Quantity++;
        else
        {
            cart.Lines.Add(new OrderLine()
            {
                ProductId = product.Id,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = 1
            });
        }

        await _context.SaveChangesAsync();

        return Result.Success($"Added {productName} to cart");
    }

    public async Task<int> UpdateCartLine(int cartId, int orderLineId, int deltaQuantity)
    {
        var cart = _context.Orders.Include(o => o.Lines).Single(o => o.Id == cartId);
        var orderline = cart.Lines.Single(l => l.Id == orderLineId);
        orderline.Quantity += deltaQuantity;
        if (orderline.Quantity <= 0)
            cart.Lines.Remove(orderline);

        await _context.SaveChangesAsync();

        return orderline.Quantity;
    }
    public async Task<bool> ChangeStatus(int cartId, OrderStatus newStatus, OrderStatus? expectedPreviousStatus = null)
    {
        var cart = _context.Orders.Include(o => o.Lines).Single(o => o.Id == cartId);
        if (expectedPreviousStatus is not null && cart.Status != expectedPreviousStatus)
            return false;

        if (cart.Status == OrderStatus.CartLike)
            cart.ReceivedAt = DateTime.UtcNow;

        cart.Status = newStatus;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task UpdateOrder(Order o1)
    {
        var o2 = _context.Orders.Include(o => o.Lines).Single(o => o.Id == o1.Id);
        if (o2 is null) return;
        o2.CreatedAt = o1.CreatedAt;
        o2.Lines = o1.Lines;
        o2.ReceivedAt = o1.ReceivedAt;
        o2.ShippingCountry = o1.ShippingCountry;
        o2.ShippingName = o1.ShippingName;
        o2.ShippingLetter = o1.ShippingLetter;
        o2.ShippingRegion = o1.ShippingRegion;
        o2.ShippingStreet = o1.ShippingStreet;
        o2.Status = o1.Status;
        o2.UserId = o1.UserId;

        await _context.SaveChangesAsync();
    }


    public async Task<List<Order>> GetAllOrdersAsync()
    {
        return await _context.Orders
            .Include(o => o.Lines)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<List<Order>> GetOrdersByStatusAsync(OrderStatus status)
    {
        return await _context.Orders
            .Where(o => o.Status == status)
            .Include(o => o.Lines)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<Order?> GetOrderByIdAsync(int orderId)
    {
        return await _context.Orders
            .Include(o => o.Lines)
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == orderId);
    }
}

using LootVault.Model;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace LootVault.Services
{
    public interface IOrderService
    {
        Task<Order[]> GetOrdersByUser(string userId);
        Task<int> CreateNewOrder(string userId);
        Task<Order?> CreateCart(string userId);
        Task<Result> AddToCart(int cartId, string productName);
        Task<int> UpdateCartLine(int cartId, int orderLineId, int deltaQuantity);
        Task<bool> ChangeStatus(int cartId, OrderStatus newStatus, OrderStatus? expectedPreviousStatus = null);
        Task UpdateOrder(Order order);
        Task<List<Order>> GetAllOrdersAsync();
        Task<List<Order>> GetOrdersByStatusAsync(OrderStatus status);
        Task<Order?> GetOrderByIdAsync(int orderId);
    }
}

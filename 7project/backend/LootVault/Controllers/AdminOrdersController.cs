using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LootVault.Model;
using LootVault.Services;

namespace LootVault.Controllers
{
    public record OrderStatusBucketDto
    {
        public OrderStatus Status { get; set; }
        public int Count { get; set; }
        public decimal TotalAmount { get; set; }
        public OrderDto[] Orders { get; set; } = [];
    }
    /// <summary>
    /// Provides administrative operations for managing and reviewing customer orders.
    /// </summary>
    [ApiController]
    [Route("api/admin/orders")]
    [Authorize(Roles = "Admin")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public AdminOrdersController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        // GET /api/admin/orders/overview
        /// <summary>
        /// Retrieves a summary of all orders grouped by their status.
        /// </summary>
        /// <returns>A list of status buckets containing aggregated order data.</returns>
        /// <response code="200">Returns the grouped overview of orders.</response>
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            var orders = await _orderService.GetAllOrdersAsync();

            var buckets = orders
                .GroupBy(o => o.Status)
                .Select(g =>
                {
                    var items = g.Select(o => new OrderDto
                    {
                        Id = o.Id.ToString(),
                        TotalAmount = o.Lines.Sum(l => l.Quantity * l.UnitPrice),
                        OrderReceivedTime = o.ReceivedAt ?? o.CreatedAt,
                        Status = o.Status,
                        UserId = o.UserId,
                        Lines = o.Lines.Select(l => new OrderLineDto
                        {
                            ProductName = l.ProductName,
                            Quantity = l.Quantity
                        }).ToArray()
                    }).ToArray();

                    return new OrderStatusBucketDto
                    {
                        Status = g.Key,
                        Count = items.Length,
                        TotalAmount = items.Sum(x => x.TotalAmount),
                        Orders = items
                    };
                })
                .OrderBy(b => b.Status)
                .ToArray();

            return Ok(buckets);
        }

        // GET /api/admin/orders
        /// <summary>
        /// Retrieves all orders in the system.
        /// </summary>
        /// <returns>A list of all orders.</returns>
        /// <response code="200">Returns the list of orders.</response>
        [HttpGet]
        public async Task<IActionResult> GetAllOrders()
        {
            var orders = await _orderService.GetAllOrdersAsync();
            return Ok(orders);
        }

        // GET /api/admin/orders/{orderId}
        /// <summary>
        /// Retrieves a specific order by its unique ID.
        /// </summary>
        /// <param name="orderId">The ID of the order to retrieve.</param>
        /// <returns>The order details if found.</returns>
        /// <response code="200">Returns the order details.</response>
        /// <response code="404">If no order with the given ID exists.</response>
        [HttpGet("{orderId}")]
        public async Task<IActionResult> GetOrderById(int orderId)
        {
            var order = await _orderService.GetOrderByIdAsync(orderId);
            if (order == null)
            {
                return NotFound(new { error = "Order not found" });
            }
            return Ok(order);
        }

        // GET /api/admin/orders/by-status/{status}
        /// <summary>
        /// Retrieves all orders with a specific status.
        /// </summary>
        /// <param name="status">The order status to filter by.</param>
        /// <returns>A bucket of orders matching the given status.</returns>
        /// <response code="200">Returns orders filtered by status.</response>
        [HttpGet("by-status/{status}")]
        public async Task<IActionResult> GetByStatus([FromRoute] OrderStatus status)
        {
            var orders = await _orderService.GetOrdersByStatusAsync(status);

            var dtos = orders.Select(o => new OrderDto
            {
                Id = o.Id.ToString(),
                TotalAmount = o.Lines.Sum(l => l.Quantity * l.UnitPrice),
                OrderReceivedTime = o.ReceivedAt ?? o.CreatedAt,
                Status = o.Status,
                Lines = o.Lines.Select(l => new OrderLineDto
                {
                    ProductName = l.ProductName,
                    Quantity = l.Quantity
                }).ToArray()
            }).ToArray();

            return Ok(new OrderStatusBucketDto
            {
                Status = status,
                Count = dtos.Length,
                TotalAmount = dtos.Sum(x => x.TotalAmount),
                Orders = dtos
            });
        }

        // GET /api/admin/orders/by-user/{userId}
        /// <summary>
        /// Retrieves all orders associated with a specific user.
        /// </summary>
        /// <param name="userId">The user ID whose orders to retrieve.</param>
        /// <returns>A list of orders belonging to the specified user.</returns>
        /// <response code="200">Returns the user's orders.</response>
        [HttpGet("by-user/{userId}")]
        public async Task<IActionResult> GetByUserId([FromRoute] string userId)
        {
            var orders = await _orderService.GetOrdersByUser(userId);
            return Ok(orders);
        }
    }
}



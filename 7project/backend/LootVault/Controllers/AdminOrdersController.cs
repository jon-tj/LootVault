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

    [ApiController]
    [Route("api/admin/orders")]
    [Authorize(Roles = "Admin")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly OrderService _orderService;

        public AdminOrdersController(OrderService orderService)
        {
            _orderService = orderService;
        }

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

        [HttpGet]
        public async Task<IActionResult> GetAllOrders()
        {
            var orders = await _orderService.GetAllOrdersAsync();
            return Ok(orders);
        }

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

        [HttpGet("by-user/{userId}")]
        public async Task<IActionResult> GetByUserId([FromRoute] string userId)
        {
            var orders = await _orderService.GetOrdersByUser(userId);
            return Ok(orders);
        }
    }
}


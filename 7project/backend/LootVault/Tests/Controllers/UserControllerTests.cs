using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;
using LootVault.Controllers;
using LootVault.Model;
using LootVault.Services;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System;

namespace LootVault.Tests.Controllers
{
    public class UserControllerTests
    {
        private readonly Mock<IUserService> _mockUserService;
        private readonly Mock<IOrderService> _mockOrderService;
        private readonly UserController _controller;

        public UserControllerTests()
        {
            _mockUserService = new Mock<IUserService>();
            _mockOrderService = new Mock<IOrderService>();

            _controller = new UserController(_mockUserService.Object, _mockOrderService.Object);

            // simulate authenticated user
            var user = new ClaimsPrincipal(new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, "user123")
            }, "mock"));

            _controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user }
            };
        }

        [Fact]
        public async Task GetOrders_ReturnsOk_WithOrders()
        {
            var orders = new[]
            {
                new Order("user123", OrderStatus.PaymentReceived)
                {
                    Id = 1,
                    Lines = new List<OrderLine>
                    {
                        new OrderLine { ProductName = "Item1", Quantity = 2, UnitPrice = 50m }
                    }
                }
            };

            var user = new User { Id = "user123" };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService.Setup(s => s.GetOrdersByUser("user123")).ReturnsAsync(orders);

            var result = await _controller.GetOrders();

            var ok = Assert.IsType<OkObjectResult>(result);
            var data = Assert.IsAssignableFrom<IEnumerable<OrderDto>>(ok.Value);
            Assert.Single(data);
            Assert.Equal(100m, data.First().TotalAmount);
        }

        [Fact]
        public async Task GetOrders_ReturnsUnauthorized_WhenNoUserId()
        {
            _controller.ControllerContext.HttpContext.User = new ClaimsPrincipal();
            var result = await _controller.GetOrders();
            Assert.IsType<UnauthorizedObjectResult>(result);
        }

        [Fact]
        public async Task GetCart_CreatesNewCart_WhenNoneExists()
        {
            var user = new User { Id = "user123", Cart = null };
            var newCart = new Order("user123", OrderStatus.CartLike) { Id = 2 };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService.Setup(s => s.CreateCart("user123")).ReturnsAsync(newCart);

            var result = await _controller.GetCart();

            var ok = Assert.IsType<OkObjectResult>(result);
            var response = Assert.IsType<GetCartResponse>(ok.Value);
            Assert.True(response.CreatedByRequest);
            Assert.Equal(newCart.Id, response.Cart.Id);
        }

        [Fact]
        public async Task AddToCart_ReturnsOk_WhenValid()
        {
            var user = new User
            {
                Id = "user123",
                CartId = 1,
                Cart = new Order("user123", OrderStatus.CartLike) { Id = 1 }
            };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService
                .Setup(s => s.AddToCart(1, "Potion"))
                .ReturnsAsync(Result.Success("Added"));

            var result = await _controller.AddToCart("Potion");

            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal("Product added to cart.", ok.Value);
        }

        [Fact]
        public async Task UpdateAmount_ReturnsOk_WithUpdatedQuantity()
        {
            var user = new User { Id = "user123", Cart = new Order("user123") { Id = 1 } };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService.Setup(s => s.UpdateCartLine(1, 10, 2)).ReturnsAsync(5);

            var request = new UpdateAmountRequest { OrderLineId = 10, DeltaQuantity = 2 };
            var result = await _controller.UpdateAmount(request);

            var ok = Assert.IsType<OkObjectResult>(result);
            var response = Assert.IsType<UpdateAmountResponse>(ok.Value);
            Assert.Equal(5, response.Quantity);
        }

        [Fact]
        public async Task MarkPending_ReturnsOk_WhenStatusUpdated()
        {
            var cart = new Order("user123", OrderStatus.CartLike) { Id = 5 };
            var user = new User { Id = "user123", Cart = cart };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService.Setup(s => s.ChangeStatus(5, OrderStatus.PaymentPending, OrderStatus.CartLike))
                             .ReturnsAsync(true);

            var result = await _controller.MarkPending();
            Assert.IsType<OkResult>(result);
        }

        [Fact]
        public async Task GetOrderById_ReturnsNotFound_WhenNoMatchingOrder()
        {
            var user = new User { Id = "user123" };
            _mockUserService.Setup(s => s.GetUserById("user123")).ReturnsAsync(user);
            _mockOrderService.Setup(s => s.GetOrdersByUser("user123")).ReturnsAsync(Array.Empty<Order>());

            var result = await _controller.GetOrderById("ABCD-1234");
            Assert.IsType<NotFoundObjectResult>(result);
        }
    }
}

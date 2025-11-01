using Xunit;
using Moq;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;
using LootVault.Controllers;
using LootVault.Services;
using LootVault.Model;
using LootVault.Hubs;
using System.Collections.Generic;
using System.Linq;

namespace LootVault.Tests.Controllers
{
    public class ProductsControllerTests
    {
        private readonly Mock<IProductService> _mockProductService;
        private readonly Mock<ILogger<ProductsController>> _mockControllerLogger;
        private readonly Mock<IHubContext<ProductHub>> _mockHub;
        private readonly Mock<ICampaignService> _mockCampaignService;
        private readonly ProductsController _controller;

        public ProductsControllerTests()
        {
            _mockProductService = new Mock<IProductService>();
            _mockControllerLogger = new Mock<ILogger<ProductsController>>();
            _mockCampaignService = new Mock<ICampaignService>();
            _mockHub = new Mock<IHubContext<ProductHub>>();

            _controller = new ProductsController(
                _mockProductService.Object,
                _mockControllerLogger.Object,
                _mockHub.Object,
                _mockCampaignService.Object
            );
        }

        [Fact]
        public async Task GetById_ReturnsNotFound_WhenProductMissing()
        {
            // Arrange
            _mockProductService.Setup(s => s.GetProductByIdAsync(It.IsAny<int>()))
                               .ReturnsAsync((Product?)null);

            // Act
            var result = await _controller.GetById(999);

            // Assert
            Assert.IsType<NotFoundResult>(result);
        }

        [Fact]
        public async Task GetById_ReturnsOk_WhenProductExists()
        {
            // Arrange
            var product = new Product { Id = 1, Name = "Test", Description = "Desc", Price = 10, Category = ProductCategory.Unknown };
            _mockProductService.Setup(s => s.GetProductByIdAsync(product.Id))
                               .ReturnsAsync(product);

            // Act
            var result = await _controller.GetById(product.Id);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returned = Assert.IsType<Product>(okResult.Value);
            Assert.Equal(product.Id, returned.Id);
        }

        [Fact]
        public void Get_ReturnsOk_WithPagination()
        {
            var products = new List<ProductDto>
            {
                new ProductDto { Name = "Item1", Description = "D1", Price = 10m, Category = ProductCategory.Unknown, Id = 1 },
                new ProductDto { Name = "Item2", Description = "D2", Price = 20m, Category = ProductCategory.Unknown, Id = 2 }
            };

            _mockProductService.Setup(s => s.GetProducts(It.IsAny<string?>(), It.IsAny<string?>(), It.IsAny<SearchMatchRequirement>()))
                               .Returns(products);

            // Act
            var result = _controller.Get(null, null, 1, 10); // Keep controller call as is

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result);
            var list = Assert.IsAssignableFrom<IEnumerable<ProductDto>>(ok.Value);
            Assert.Equal(2, list.Count());
        }

        [Fact]
        public void GetCategories_ReturnsOk_WithList()
        {
            // Arrange
            var categories = new List<ProductCategoryDto>
            {
                new ProductCategoryDto("Unknown", "unknown-icon"),
                new ProductCategoryDto("Weapon", "weapon-icon")
            };

            _mockProductService.Setup(s => s.GetCategories())
                               .Returns(categories);

            // Act
            var result = _controller.GetCategories();

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result);
            var returned = Assert.IsAssignableFrom<IEnumerable<ProductCategoryDto>>(ok.Value);
            Assert.Equal(2, returned.Count());
        }
    }
}

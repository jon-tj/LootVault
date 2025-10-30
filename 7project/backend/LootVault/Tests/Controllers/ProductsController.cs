using Xunit;
using Moq;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;
using LootVault.Controllers;
using LootVault.Services;
using LootVault.Model;
using LootVault.Data;
using LootVault.Hubs;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;


namespace LootVault.Tests.Controllers
{
    public class ProductsControllerTests
    {
        private readonly Mock<ILogger<ProductService>> _mockServiceLogger;
        private readonly Mock<IEntitySearchAlgorithm<Product>> _mockSearch;
        private readonly Mock<ILogger<ProductsController>> _mockControllerLogger;
        private readonly Mock<IHubContext<ProductHub>> _mockHub;

        private readonly LootContext _dbContext;
        private readonly ProductService _productService;
        private readonly ProductsController _controller;

        public ProductsControllerTests()
        {
            // Set up in-memory EF Core context
            var options = new DbContextOptionsBuilder<LootContext>()
                .UseInMemoryDatabase(databaseName: "LootVaultTestDb")
                .Options;
            _dbContext = new LootContext(options);

            _mockServiceLogger = new Mock<ILogger<ProductService>>();
            _mockSearch = new Mock<IEntitySearchAlgorithm<Product>>();
            _mockControllerLogger = new Mock<ILogger<ProductsController>>();
            _mockHub = new Mock<IHubContext<ProductHub>>();

            // Initialize service and controller
            _productService = new ProductService(_dbContext, _mockServiceLogger.Object, _mockSearch.Object);
            _controller = new ProductsController(_productService, _mockControllerLogger.Object, _mockHub.Object);
        }

        [Fact]
        public async Task GetById_ReturnsNotFound_WhenProductMissing()
        {
            // Act
            var result = await _controller.GetById(999); // nonexistent id

            // Assert
            Assert.IsType<NotFoundResult>(result);
        }

        [Fact]
        public async Task GetById_ReturnsOk_WhenProductExists()
        {
            // Arrange
            var product = new Product { Name = "Test", Description = "Desc", Price = 10, Category = ProductCategory.Unknown };
            _dbContext.Products.Add(product);
            await _dbContext.SaveChangesAsync();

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
            // Arrange
            _dbContext.Products.AddRange(
                new Product { Name = "Item1", Description = "D1", Price = 1, Category = ProductCategory.Unknown },
                new Product { Name = "Item2", Description = "D2", Price = 2, Category = ProductCategory.Unknown }
            );
            _dbContext.SaveChanges();

            _mockSearch.Setup(s => s.Search(It.IsAny<IQueryable<Product>>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<SearchMatchRequirement>()))
                       .Returns(_dbContext.Products.AsQueryable());

            // Act
            var result = _controller.Get(null, null, 1, 10);

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result);
            var list = Assert.IsAssignableFrom<IEnumerable<ProductDto>>(ok.Value);
            Assert.NotEmpty(list);
        }

        [Fact]
        public void GetCategories_ReturnsOk_WithList()
        {
            // Act
            var result = _controller.GetCategories();

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result);
            var categories = Assert.IsAssignableFrom<IEnumerable<ProductCategoryDto>>(ok.Value);
            Assert.True(categories.Any());
        }
    }
}

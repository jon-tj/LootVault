using Xunit;
using Moq;
using LootVault.Services;
using LootVault.Controllers;
using LootVault.Model;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Linq;

namespace LootVault.Tests.Controllers
{
    public class CampaignsControllerTests
    {
        private readonly Mock<ICampaignService> _mockCampaignService;
        private readonly CampaignsController _controller;

        public CampaignsControllerTests()
        {
            _mockCampaignService = new Mock<ICampaignService>();
            _controller = new CampaignsController(_mockCampaignService.Object);
        }

        [Fact]
        public void Get_ReturnsOk_WithAllCampaigns()
        {
            // Arrange
            var campaigns = new List<CampaignDto>
            {
                new CampaignDto
                {
                    Id = 1,
                    Name = "Winter Buff Sale",
                    Category = ProductCategory.Buffs,
                    Description = "Boost packs discount",
                    ImageUrl = "img1.png",
                    Method = DiscountMethod.Percent,
                    Value = 25,
                    ValidFrom = System.DateTime.UtcNow,
                    ValidUntil = System.DateTime.UtcNow.AddDays(7)
                },
                new CampaignDto
                {
                    Id = 2,
                    Name = "Console Clearance",
                    Category = ProductCategory.Consoles,
                    Description = "Console price drop",
                    ImageUrl = "img2.png",
                    Method = DiscountMethod.Amount,
                    Value = 50,
                    ValidFrom = System.DateTime.UtcNow,
                    ValidUntil = System.DateTime.UtcNow.AddDays(5)
                }
            };

            _mockCampaignService
                .Setup(s => s.GetCampaigns(null, null))
                .Returns(campaigns);

            // Act
            var result = _controller.Get(null, null);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returned = Assert.IsAssignableFrom<IEnumerable<CampaignDto>>(okResult.Value);
            Assert.Equal(2, returned.Count());
        }

        [Fact]
        public void Get_ReturnsOk_WithCategoryFilter()
        {
            // Arrange
            var filtered = new List<CampaignDto>
            {
                new CampaignDto
                {
                    Id = 3,
                    Name = "Buff Week",
                    Category = ProductCategory.Buffs,
                    Description = "All buffs 20% off",
                    ImageUrl = "buffs.png",
                    Method = DiscountMethod.Percent,
                    Value = 20,
                    ValidFrom = System.DateTime.UtcNow,
                    ValidUntil = System.DateTime.UtcNow.AddDays(10)
                }
            };

            _mockCampaignService
                .Setup(s => s.GetCampaigns("Buffs", null))
                .Returns(filtered);

            // Act
            var result = _controller.Get("Buffs", null);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returned = Assert.IsAssignableFrom<IEnumerable<CampaignDto>>(okResult.Value);
            Assert.Single(returned);
            Assert.Equal(ProductCategory.Buffs, returned.First().Category);
        }

        [Fact]
        public void Get_ReturnsOk_WithNameFilter()
        {
            // Arrange
            var filtered = new List<CampaignDto>
            {
                new CampaignDto
                {
                    Id = 4,
                    Name = "Merch Madness",
                    Category = ProductCategory.Merch,
                    Description = "Merch discounts",
                    ImageUrl = "merch.png",
                    Method = DiscountMethod.Amount,
                    Value = 10,
                    ValidFrom = System.DateTime.UtcNow,
                    ValidUntil = System.DateTime.UtcNow.AddDays(2)
                }
            };

            _mockCampaignService
                .Setup(s => s.GetCampaigns(null, "Merch Madness"))
                .Returns(filtered);

            // Act
            var result = _controller.Get(null, "Merch Madness");

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            var returned = Assert.IsAssignableFrom<IEnumerable<CampaignDto>>(okResult.Value);
            Assert.Single(returned);
            Assert.Contains("Merch", returned.First().Name);
        }
    }
}

using LootVault.Controllers;
using LootVault.Model;
using LootVault.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Xunit;

namespace LootVault.Tests.Controllers
{
    public class ReviewsControllerTests
    {
        private readonly Mock<IReviewService> _mockReviewService;
        private readonly ReviewsController _controller;

        public ReviewsControllerTests()
        {
            _mockReviewService = new Mock<IReviewService>();
            _controller = new ReviewsController(_mockReviewService.Object);

            // simulate authenticated user
            var user = new ClaimsPrincipal(new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, "user123"),
                new Claim(ClaimTypes.Email, "user@example.com")
            }, "mock"));

            _controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user }
            };
        }

        [Fact]
        public async Task GetByProductId_ReturnsOk_WithReviews()
        {
            var reviews = new List<ProductReview>
            {
                new ProductReview { Id = 1, ProductId = 42, Author = "user", AuthorId = "user123", Body = "Nice!", Rating = 5 }
            };

            _mockReviewService.Setup(s => s.GetReviewsForProductAsync(42))
                              .ReturnsAsync(reviews);

            var result = await _controller.GetByProductId(42);

            var ok = Assert.IsType<OkObjectResult>(result);
            var data = Assert.IsAssignableFrom<IEnumerable<ProductReview>>(ok.Value);
            Assert.Single(data);
            Assert.Equal(42, ((ProductReview)data.AsList()[0]).ProductId);
        }

        [Fact]
        public async Task Get_ReturnsOk_WithReview()
        {
            var review = new ProductReview { Id = 1, ProductId = 42, Author = "user", AuthorId = "user123", Body = "Nice!", Rating = 5 };
            _mockReviewService.Setup(s => s.GetReviewByIdAsync(1)).ReturnsAsync(review);

            var result = await _controller.Get(1);

            var ok = Assert.IsType<OkObjectResult>(result);
            var data = Assert.IsType<ProductReview>(ok.Value);
            Assert.Equal(1, data.Id);
        }

        [Fact]
        public async Task Create_ReturnsCreated_WithReview()
        {
            var request = new CreateReviewRequest { ProductId = 42, Body = "Great!", Rating = 4 };
            var createdReview = new ProductReview
            {
                Id = 99, ProductId = 42, Body = "Great!", Rating = 4,
                Author = "user", AuthorId = "user123"
            };

            _mockReviewService.Setup(s => s.CreateReviewAsync(It.IsAny<ProductReview>()))
                              .ReturnsAsync(createdReview);

            var result = await _controller.Create(request);

            var created = Assert.IsType<CreatedAtActionResult>(result);
            var review = Assert.IsType<ProductReview>(created.Value);
            Assert.Equal(99, review.Id);
            Assert.Equal("user", review.Author);
        }

        [Fact]
        public async Task Like_IncrementsLikes()
        {
            _mockReviewService.Setup(s => s.ChangeLikesAmount(1, 1)).ReturnsAsync(5);

            var result = await _controller.Like(1);

            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(5, ok.Value);
        }

        [Fact]
        public async Task UnLike_DecrementsLikes()
        {
            _mockReviewService.Setup(s => s.ChangeLikesAmount(1, -1)).ReturnsAsync(3);

            var result = await _controller.UnLike(1);

            var ok = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(3, ok.Value);
        }

        [Fact]
        public async Task Delete_ReturnsNoContent_WhenDeleted()
        {
            _mockReviewService.Setup(s => s.DeleteReviewAsync(1)).ReturnsAsync(true);

            var result = await _controller.Delete(1);

            Assert.IsType<NoContentResult>(result);
        }

        [Fact]
        public async Task Delete_ReturnsNotFound_WhenNotExists()
        {
            _mockReviewService.Setup(s => s.DeleteReviewAsync(1)).ReturnsAsync(false);

            var result = await _controller.Delete(1);

            Assert.IsType<NotFoundResult>(result);
        }
    }

    static class EnumerableExtensions
    {
        public static List<T> AsList<T>(this IEnumerable<T> source) => new List<T>(source);
    }
}

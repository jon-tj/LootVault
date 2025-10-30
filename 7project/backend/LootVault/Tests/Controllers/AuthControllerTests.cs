using LootVault.Controllers;
using LootVault.Model;
using LootVault.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace LootVault.Tests.Controllers
{
    public class AuthControllerTests
    {
        private readonly Mock<IUserService> _mockUserService;
        private readonly Mock<UserManager<User>> _mockUserManager;
        private readonly Mock<IConfiguration> _mockConfiguration;
        private readonly AuthController _controller;

        public AuthControllerTests()
        {
            _mockUserService = new Mock<IUserService>();
            _mockConfiguration = new Mock<IConfiguration>();
            _mockConfiguration.Setup(c => c["Jwt:Key"]).Returns("01234567890123456789012345678901"); // 32 chars = 256 bits
            _mockConfiguration.Setup(c => c["Jwt:Issuer"]).Returns("TestIssuer");
            _mockConfiguration.Setup(c => c["Jwt:Audience"]).Returns("TestAudience");

            var userStore = new Mock<IUserStore<User>>().Object;
            _mockUserManager = new Mock<UserManager<User>>(
                userStore,
                Mock.Of<IOptions<IdentityOptions>>(),
                Mock.Of<IPasswordHasher<User>>(),
                new IUserValidator<User>[0],
                new IPasswordValidator<User>[0],
                Mock.Of<ILookupNormalizer>(),
                Mock.Of<IdentityErrorDescriber>(),
                Mock.Of<IServiceProvider>(),
                Mock.Of<ILogger<UserManager<User>>>()
            );

            _controller = new AuthController(_mockUserService.Object)
            {
                ControllerContext = new ControllerContext
                {
                    HttpContext = new DefaultHttpContext()
                    {
                        RequestServices = new ServiceProviderStub(_mockConfiguration.Object, _mockUserManager.Object)
                    }
                }
            };
        }

        [Fact]
        public async Task Register_ReturnsOk_WhenSuccess()
        {
            var request = new AuthController.RegisterRequest { Email = "test@test.com", Password = "Password123!" };
            _mockUserService.Setup(s => s.Register(request.Email, request.Password))
                            .ReturnsAsync(Result.Success("Registered"));

            var result = await _controller.Register(request);

            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal("Registered", ((dynamic)okResult.Value!).message);
        }

        [Fact]
        public async Task Login_ReturnsOk_WithToken_WhenSuccess()
        {
            var request = new AuthController.LoginRequest { Email = "test@test.com", Password = "Password123!" };
            var user = new User { Id = "1", Email = request.Email };

            _mockUserService.Setup(s => s.ValidateLogin(request.Email, request.Password))
                            .ReturnsAsync(Result.Success());

            _mockUserService.Setup(s => s.GetUserByEmail(request.Email))
                            .ReturnsAsync(user);

            _mockUserManager.Setup(u => u.GetRolesAsync(user))
                            .ReturnsAsync(new List<string> { "Admin" });

            var result = await _controller.Login(request);

            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(request.Email, ((dynamic)okResult.Value!).email);
            Assert.NotNull(((dynamic)okResult.Value).token);
        }
    }

    public class ServiceProviderStub : System.IServiceProvider
    {
        private readonly IConfiguration _config;
        private readonly UserManager<User> _userManager;

        public ServiceProviderStub(IConfiguration config, UserManager<User> userManager)
        {
            _config = config;
            _userManager = userManager;
        }

        public object? GetService(System.Type serviceType)
        {
            return serviceType == typeof(IConfiguration) ? _config :
                   serviceType == typeof(UserManager<User>) ? _userManager : null;
        }
    }
}

using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using LootVault.Model;
using LootVault.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using System.Text;

namespace LootVault.Services
{
    public class UserService
    {
        private readonly UserManager<User> _userManager;
        private readonly SignInManager<User> _signInManager;
        private readonly IConfiguration _config;
        private readonly IEmailService _emailService;
        private ILogger<UserService> _logger;

        public UserService(UserManager<User> userManager, SignInManager<User> signInManager, IConfiguration config, IEmailService emailService, ILogger<UserService> logger)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _config = config;
            _emailService = emailService;
            _logger = logger;
        }
        public async Task<Result> Register(string email, string password)
        {
            var existingUser = await _userManager.FindByEmailAsync(email);
            if (existingUser != null)
                return Result.Failure("Email already exists");

            var user = new User { UserName = email, Email = email };
            var creationResult = await _userManager.CreateAsync(user, password);

            if (!creationResult.Succeeded)
            {
                // Join all error messages into a single string
                var errors = string.Join(", ", creationResult.Errors.Select(e => e.Description));
                return Result.Failure(errors);
            }

            try
            {
                await _emailService.SendWelcomeEmailAsync(user.Email, user.UserName, verifierUrl: "https://link_to_verification.com/verify?token=abc123");
            } catch (InvalidOperationException) {
                _logger.LogWarning($"Failed to send welcome email to '{user.Email}'");
            }

            return Result.Success("User created");
        }

        public async Task<Result> ValidateLogin(string email, string password)
        {
            var user = await _userManager.FindByEmailAsync(email);
            if (user == null)
                return Result.Failure("Invalid credentials");

            var signInResult = await _signInManager.CheckPasswordSignInAsync(user, password, false);
            if (!signInResult.Succeeded)
                return Result.Failure("Invalid credentials");

            return Result.Success();
        }

        public async Task<User?> GetUserByEmail(string email)
        {
            return await _userManager.FindByEmailAsync(email);
        }

    // ...existing code...
}
}

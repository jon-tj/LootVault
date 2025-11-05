using Microsoft.AspNetCore.Identity;
using LootVault.Model;
using Microsoft.EntityFrameworkCore;
using LootVault.Data;
using LootVault.Services.Email;
using Microsoft.AspNetCore.WebUtilities;
using System.Text;

namespace LootVault.Services;

// Probably frontendBaseUrl could be replaced with {request?.Scheme}://{request?.Host} where request is _httpContextAccessor.HttpContext?.Request
public class UserService : IUserService
{
    private static string MaskEmail(string email)
    {
        if (string.IsNullOrEmpty(email))
            return string.Empty;
        email = email.Replace("\r", "").Replace("\n", "");
        var atIdx = email.IndexOf('@');
        if (atIdx <= 1) return "***" + email.Substring(atIdx); // can't mask
        return email.Substring(0, 1) + "***" + email.Substring(atIdx);
    }

    private readonly UserManager<User> _userManager;
    private readonly SignInManager<User> _signInManager;
    private readonly IEmailService _emailService;
    private readonly LootContext _context;
    private readonly IConfiguration _configuration;
    private ILogger<UserService> _logger;

    public UserService(UserManager<User> userManager, SignInManager<User> signInManager, IEmailService emailService, LootContext context, ILogger<UserService> logger, IConfiguration configuration)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _emailService = emailService;
        _context = context;
        _configuration = configuration;
        _logger = logger;
    }
    public async Task<Result> Register(string email, string password)
    {
        var existingUser = await _userManager.FindByEmailAsync(email);
        if (existingUser != null) return Result.Failure("Email already exists");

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
            await SendEmailConfirmationAsync(user);
        }
        catch (InvalidOperationException)
        {
            // Sanitize user input for log safety by removing CR/LF characters
            _logger.LogWarning($"Failed to send welcome email to '{MaskEmail(user.Email)}'");
        }

        return Result.Success("User created. Please check your email to verify your account.");
    }

    public async Task<Result> ValidateLogin(string email, string password)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
            return Result.Failure("Invalid credentials");

        if (!user.IsDemo && !user.EmailConfirmed)
            return Result.Failure("Email not confirmed");

        var signInResult = await _signInManager.CheckPasswordSignInAsync(user, password, false);
        if (!signInResult.Succeeded)
            return Result.Failure("Invalid credentials");

        return Result.Success();
    }

    public async Task<User?> GetUserByEmail(string email)
    {
        return await _userManager.FindByEmailAsync(email);
    }

    public async Task<User?> GetUserById(string userId)
    {
        return await _context.User
            .Include(u => u.Cart)
                .ThenInclude(c => c!.Lines)
            .FirstOrDefaultAsync(u => u.Id == userId);
    }

    public async Task<Result> ConfirmEmail(string userId, string token)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user == null) return Result.Failure("Invalid user.");
        if (user.EmailConfirmed) return Result.Failure("Email is already confirmed.");

        string decodedToken;
        try
        {
            var decodedBytes = WebEncoders.Base64UrlDecode(token);
            decodedToken = Encoding.UTF8.GetString(decodedBytes);
        }
        catch (FormatException)
        {
            return Result.Failure("Invalid token.");
        }
        var result = await _userManager.ConfirmEmailAsync(user, decodedToken);

        if (result.Succeeded) return Result.Success("Email confirmed.");

        var errors = result.Errors.Select(e => e.Description).ToList();
        var errorText = string.Join(", ", errors);

        if (errors.Any(e => e.Contains("Optimistic concurrency failure", StringComparison.OrdinalIgnoreCase))) // For concurrency issues, re-check
        {
            var freshUser = await _userManager.FindByIdAsync(userId);
            if (freshUser?.EmailConfirmed == true) return Result.Success("Email confirmed.");
        }

        return Result.Failure(errorText);
    }

    private async Task SendEmailConfirmationAsync(User user)
    {
        var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
        var encodedToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
        var frontendBaseUrl = Environment.GetEnvironmentVariable("FRONTEND_URL") ?? _configuration["App:FrontendUrl"] ?? "http://localhost:3000";
        var verificationUrl = $"{frontendBaseUrl}/verify-email?userId={user.Id}&token={encodedToken}";
        await _emailService.SendWelcomeEmailAsync(user.Email!, user.UserName ?? user.Email!, verifierUrl: verificationUrl);
    }

    public async Task<Result> ResendConfirmationEmail(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null) return Result.Failure("Account with this email was not found.");
        if (user.EmailConfirmed) return Result.Failure("Email is already verified.");

        try
        {
            await SendEmailConfirmationAsync(user);
            return Result.Success("A new verification email has been sent.");
        }
        catch (InvalidOperationException)
        {
            _logger.LogWarning($"Failed to resend verification email to '{MaskEmail(user.Email ?? "")}'");
            return Result.Failure("Unable to send verification email at this time.");
        }
    }
}

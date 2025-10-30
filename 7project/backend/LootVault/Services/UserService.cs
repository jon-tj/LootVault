using Microsoft.AspNetCore.Identity;
using LootVault.Model;
using Microsoft.EntityFrameworkCore;
using LootVault.Data;
using LootVault.Services.Email;

namespace LootVault.Services;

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
    private ILogger<UserService> _logger;

    public UserService(UserManager<User> userManager, SignInManager<User> signInManager, IEmailService emailService, LootContext context, ILogger<UserService> logger)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _emailService = emailService;
        _context = context;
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
        }
        catch (InvalidOperationException)
        {
            // Sanitize user input for log safety by removing CR/LF characters
            _logger.LogWarning($"Failed to send welcome email to '{MaskEmail(user.Email)}'");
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

    public async Task<User?> GetUserById(string userId)
    {
        return await _context.User
            .Include(u => u.Cart)
                .ThenInclude(c => c!.Lines)
            .FirstOrDefaultAsync(u => u.Id == userId);
    }
}

using LootVault.Model;
using LootVault.Services.Email;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.EntityFrameworkCore;

namespace LootVault.Controllers;

/// <summary>
/// Provides administrative operations for managing users, their roles,
/// and email verification state.
/// </summary>
[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = "Admin")]
public class AdminUsersController : ControllerBase
{
    private readonly UserManager<User> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _config;

    public AdminUsersController(
        UserManager<User> userManager,
        RoleManager<IdentityRole> roleManager,
        IEmailService emailService,
        IConfiguration config)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _emailService = emailService;
        _config = config;
    }

    // GET /api/admin/users
    /// <summary>
    /// Retrieves all users along with their roles and email verification status.
    /// </summary>
    /// <returns>A list of users with role and email metadata.</returns>
    /// <response code="200">Returns the list of users.</response>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AdminUserDto>>> GetAll()
    {
        var users = await _userManager.Users
            .OrderBy(u => u.Email)
            .ToListAsync();

        var results = new List<AdminUserDto>();

        foreach (var u in users)
        {
            var roles = await _userManager.GetRolesAsync(u);

            results.Add(new AdminUserDto
            {
                Id = u.Id,
                Email = u.Email,
                EmailConfirmed = u.EmailConfirmed,
                Roles = roles
            });
        }

        return Ok(results);
    }

    // GET /api/admin/users/roles
    /// <summary>
    /// Retrieves the list of available roles defined for the application.
    /// </summary>
    /// <returns>A list of role names.</returns>
    /// <response code="200">Returns the list of roles.</response>
    [HttpGet("roles")]
    public ActionResult<IEnumerable<string>> GetAvailableRoles()
    {
        var names = Enum.GetNames(typeof(UserRoles));
        return Ok(names);
    }

    // POST /api/admin/users/{id}/roles/{role}
    /// <summary>
    /// Assigns a role to the specified user.
    /// </summary>
    /// <param name="id">The ID of the user to update.</param>
    /// <param name="role">The name of the role to assign.</param>
    /// <returns>No content on success.</returns>
    /// <response code="204">The role was added (or the user already had the role).</response>
    /// <response code="400">The role could not be created/assigned.</response>
    /// <response code="404">If a user with the given ID does not exist.</response>
    [HttpPost("{id}/roles/{role}")]
    public async Task<IActionResult> AddRole(string id, string role)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null) return NotFound();

        // Ensure role exists
        if (!await _roleManager.RoleExistsAsync(role))
        {
            var create = await _roleManager.CreateAsync(new IdentityRole(role));
            if (!create.Succeeded) return BadRequest(create.Errors);
        }

        if (await _userManager.IsInRoleAsync(user, role))
            return NoContent();

        var result = await _userManager.AddToRoleAsync(user, role);
        if (!result.Succeeded) return BadRequest(result.Errors);

        return NoContent();
    }

    // DELETE /api/admin/users/{id}/roles/{role}
    /// <summary>
    /// Removes a role from the specified user.
    /// </summary>
    /// <param name="id">The ID of the user to update.</param>
    /// <param name="role">The name of the role to remove.</param>
    /// <returns>No content on success.</returns>
    /// <response code="204">The role was removed (or the user did not have the role).</response>
    /// <response code="400">
    /// The operation is not allowed (for example, attempting to remove your own Admin role),
    /// or the role could not be removed.
    /// </response>
    /// <response code="404">If a user with the given ID does not exist.</response>
    [HttpDelete("{id}/roles/{role}")]
    public async Task<IActionResult> RemoveRole(string id, string role)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null) return NotFound();

        // Don't allow an admin to remove their own Admin role
        var currentUserId =
            User.FindFirstValue(ClaimTypes.NameIdentifier) ??
            User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        if (string.Equals(role, UserRoles.Admin.ToString(), StringComparison.OrdinalIgnoreCase) &&
            currentUserId != null &&
            user.Id == currentUserId)
        {
            return BadRequest("You cannot remove your own Admin role.");
        }

        if (!await _userManager.IsInRoleAsync(user, role))
            return NoContent();

        var result = await _userManager.RemoveFromRoleAsync(user, role);
        if (!result.Succeeded) return BadRequest(result.Errors);

        return NoContent();
    }

    // POST /api/admin/users/{id}/verify-email
    /// <summary>
    /// Marks a user's email address as verified (admin override).
    /// </summary>
    /// <param name="id">The ID of the user whose email to verify.</param>
    /// <returns>No content on success.</returns>
    /// <response code="204">The email was marked as verified (or was already verified).</response>
    /// <response code="400">If the user could not be updated.</response>
    /// <response code="404">If a user with the given ID does not exist.</response>
    [HttpPost("{id}/verify-email")]
    public async Task<IActionResult> VerifyEmail(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null) return NotFound();

        if (user.EmailConfirmed) return NoContent();

        user.EmailConfirmed = true;
        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded) return BadRequest(result.Errors);

        return NoContent();
    }

    // POST /api/admin/users/{id}/resend-confirmation
    /// <summary>
    /// Resends the standard email confirmation / welcome message to a user.
    /// </summary>
    /// <param name="id">The ID of the user to whom the email should be sent.</param>
    /// <returns>No content on success.</returns>
    /// <response code="204">The confirmation email was re-sent.</response>
    /// <response code="400">If the user has no email address or sending failed.</response>
    /// <response code="404">If a user with the given ID does not exist.</response>
    [HttpPost("{id}/resend-confirmation")]
    public async Task<IActionResult> ResendConfirmation(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null) return NotFound();
        if (string.IsNullOrWhiteSpace(user.Email))
            return BadRequest("User has no email address.");

        // Frontend base URL for verify link
        var frontendBase =
            Environment.GetEnvironmentVariable("FRONTEND_BASE_URL") ??
            _config.GetValue<string>("FrontendBaseUrl") ??
            "http://localhost:3000";

        var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);

        var verifierUrl =
            $"{frontendBase}/verify-email?userId={Uri.EscapeDataString(user.Id)}&token={Uri.EscapeDataString(token)}";

        var displayName = !string.IsNullOrWhiteSpace(user.UserName)
            ? user.UserName!
            : (user.Email!.Split('@')[0]);

        // Reuse existing welcome/verification email
        await _emailService.SendWelcomeEmailAsync(
            user.Email!,
            displayName,
            verifierUrl,
            subjectOverride: "Verify your LootVault email");

        return NoContent();
    }

    /// <summary>
    /// Represents a user in the admin users view, including roles and email status.
    /// </summary>
    public class AdminUserDto
    {
        public string Id { get; set; } = default!;
        public string? Email { get; set; }
        public bool EmailConfirmed { get; set; }
        public IList<string> Roles { get; set; } = new List<string>();
    }
}


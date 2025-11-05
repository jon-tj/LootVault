
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using LootVault.Model;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using LootVault.Services;

/*
by da way: "Protect routes with Authorize"

using Microsoft.AspNetCore.Authorization;

[Authorize]
*/

namespace LootVault.Controllers
{
    /// <summary>
    /// Handles user authentication and registration,
    /// including JWT token generation for login sessions.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IUserService _userService;

        public AuthController(IUserService userService)
        {
            _userService = userService;
        }

        // POST /api/auth/register
        /// <summary>
        /// Registers a new user with email and password.
        /// </summary>
        /// <param name="request">The registration request containing email and password.</param>
        /// <returns>A confirmation message on success or an error if registration fails.</returns>
        /// <response code="200">User registered successfully.</response>
        /// <response code="400">Invalid registration request.</response>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var res = await _userService.Register(request.Email, request.Password);
            if (res.isSuccess)
                return Ok(new { message = res.Message });
            return BadRequest(new { error = res.Error });
        }

        // POST /api/auth/login
        /// <summary>
        /// Logs a user in and generates a JWT token for authentication.
        /// </summary>
        /// <param name="request">The login request containing email and password.</param>
        /// <returns>A JWT token and email if login succeeds.</returns>
        /// <response code="200">Login successful, token returned.</response>
        /// <response code="401">Invalid credentials.</response>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var res = await _userService.ValidateLogin(request.Email, request.Password);
            if (res.isSuccess)
            {
                // You need to fetch the user to generate the token
                var user = await _userService.GetUserByEmail(request.Email);
                var token = GenerateJwtToken(user!);
                return Ok(new { token, email = request.Email });
            }
            return Unauthorized(new { error = res.Error });
        }

        /// <summary>
        /// Generates a JWT token for the given user.
        /// </summary>
        /// <param name="user">The user for whom to generate a token.</param>
        /// <returns>A signed JWT token string.</returns>
        private string GenerateJwtToken(User user)
        {
            var jwtKey = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Key"];
            var jwtIssuer = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Issuer"];
            var jwtAudience = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Audience"];
            var userManager = HttpContext.RequestServices.GetService<UserManager<User>>();

            var roles = userManager!.GetRolesAsync(user).Result;

            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? ""),
                // new Claim(ClaimTypes.Role, "Admin") // give everyone admin :) haha, watch the world burn |:>
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            // add role claims
            foreach (var role in roles)
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
            }

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(7),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        /// <summary>
        /// Confirms a user's email using the verification token sent by email.
        /// </summary>
        /// <param name="userId">The user's ID.</param>
        /// <param name="token">The email confirmation token.</param>
        /// <returns>Status of the confirmation.</returns>
        /// <response code="200">Email confirmed successfully.</response>
        /// <response code="400">Invalid user or token.</response>
        [HttpGet("confirm-email")]
        public async Task<IActionResult> ConfirmEmail([FromQuery] string userId, [FromQuery] string token)
        {
            if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(token)) return BadRequest(new { error = "userId and token are required." });
            var res = await _userService.ConfirmEmail(userId, token);
            if (res.isSuccess) return Ok(new { message = res.Message });
            return BadRequest(new { error = res.Error });
        }

        /// <summary>
        /// Resends the email verification link to the given email if the account exists and is not yet verified.
        /// </summary>
        /// <param name="request">The request containing the email address.</param>
        /// <returns>Status of the resend operation.</returns>
        /// <response code="200">Verification email sent.</response>
        /// <response code="400">Invalid request or email already verified.</response>
        [HttpPost("resend-confirmation")]
        public async Task<IActionResult> ResendConfirmation([FromBody] ResendConfirmationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email)) return BadRequest(new { error = "Email is required." });
            var res = await _userService.ResendConfirmationEmail(request.Email);
            if (res.isSuccess) return Ok(new { message = res.Message });
            return BadRequest(new { error = res.Error });
        }

        /// <summary>
        /// Represents a registration request payload.
        /// </summary>
        public class RegisterRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        /// <summary>
        /// Represents a login request payload.
        /// </summary>
        public class LoginRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        /// <summary>
        /// Represents a resend confirmation email request payload.
        /// </summary>
        public class ResendConfirmationRequest
        {
            public string Email { get; set; } = string.Empty;
        }

    }
}

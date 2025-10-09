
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
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly UserService _userService;

        public AuthController(UserService userService)
        {
            _userService = userService;
        }
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var res = await _userService.Register(request.Email, request.Password);
            if (res.isSuccess)
                return Ok(new { message = res.Message });
            return BadRequest(new { error = res.Error });
        }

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

        public class RegisterRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;

        }

        public class LoginRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;

        }

    }
}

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
                var token = GenerateJwtToken(user);
                return Ok(new { token, email = request.Email });
            }
            return Unauthorized(new { error = res.Error });
        }

        private string GenerateJwtToken(User user)
        {
            var jwtKey = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Key"];
            var jwtIssuer = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Issuer"];
            var jwtAudience = HttpContext.RequestServices.GetService<IConfiguration>()?["Jwt:Audience"];

            var claims = new[]
            {
                new System.Security.Claims.Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub, user.Id),
                new System.Security.Claims.Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Email, user.Email),
                new System.Security.Claims.Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var key = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(jwtKey));
            var creds = new Microsoft.IdentityModel.Tokens.SigningCredentials(key, Microsoft.IdentityModel.Tokens.SecurityAlgorithms.HmacSha256);

            var token = new System.IdentityModel.Tokens.Jwt.JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(7),
                signingCredentials: creds
            );

            return new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().WriteToken(token);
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
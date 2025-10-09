
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using LootVault.Services;
using Microsoft.AspNetCore.Authorization;
using System.IdentityModel.Tokens.Jwt;

namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly UserService _userService;

        public UserController(UserService userService)
        {
            _userService = userService;
        }

        [Authorize]
        [HttpGet("getCart")]
        public async Task<IActionResult> GetCart()
        {
            //var userId = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return Ok(userId);
        }
    }
}
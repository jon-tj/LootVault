using LootVault.Model;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;

// API Controller for Products
namespace LootVault.Controllers
{
    [ApiController]
    [Route("api/images")]
    public class ImageController : ControllerBase
    {
        [HttpGet("{imageName}")]
        public IActionResult GetImage(string imageName)
        {
            var imagePath = Path.Combine(Directory.GetCurrentDirectory(), "CardImages", "Compiled", imageName);

            if (!System.IO.File.Exists(imagePath))
                return Unauthorized();

            var image = System.IO.File.OpenRead(imagePath);
            return File(image, "image/png"); // set correct content type
        }
    }
}

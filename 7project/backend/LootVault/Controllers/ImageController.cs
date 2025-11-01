using LootVault.Model;
using Microsoft.AspNetCore.Mvc;
using SixLabors.ImageSharp;
using System.Text.RegularExpressions;
using SixLabors.ImageSharp.Formats;
using SixLabors.ImageSharp.Formats.Bmp;
using SixLabors.ImageSharp.Formats.Gif;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Processing;
using System.IO;

namespace LootVault.Controllers
{
    /// <summary>
    /// Serves images, including random and resized images for products or cards.
    /// </summary>
    [ApiController]
    [Route("api/images")]
    public class ImageController : ControllerBase
    {
        private static readonly HashSet<string> AllowedExts = new(StringComparer.OrdinalIgnoreCase) { ".png", ".jpg", ".jpeg", ".gif", ".bmp" };
        private static string GetImagesRoot()
        {
            var fromEnv = Environment.GetEnvironmentVariable("CARD_IMAGES_PATH");
            return !string.IsNullOrWhiteSpace(fromEnv)
                ? fromEnv
                : Path.Combine(AppContext.BaseDirectory, "CardImages");
        }

        // GET /api/images/random
        /// <summary>
        /// Returns a random image from the compiled and cache images directory. Supports optional width and format parameters.
        /// </summary>
        [HttpGet("random")]
        public IActionResult GetRandomImage([FromQuery] int? width, [FromQuery] string? type)
        {
            var basePath = GetImagesRoot();
            var compiledDir = Path.Combine(basePath, "Compiled");
            var cachedDir = Path.Combine(basePath, "Cache");
            var dirs = new[] { compiledDir, cachedDir }.Where(Directory.Exists);
            var candidates = dirs.SelectMany(d => Directory.EnumerateFiles(d)).Where(p => AllowedExts.Contains(Path.GetExtension(p))).ToArray();
            if (candidates.Length == 0) return NotFound("No images available in Compiled or Cached directories.");

            var candidates = Directory.EnumerateFiles(sourceDir)
                .Where(p => AllowedExts.Contains(Path.GetExtension(p)))
                .ToArray();

            var sourcePath = candidates[Random.Shared.Next(candidates.Length)];
            return ServeImage(sourcePath, width, type);
        }

        // GET /api/images/{name}
        /// <summary>
        /// Returns a specific image by name. Supports optional width and format parameters.
        /// </summary>
        [HttpGet("{name}")]
        public IActionResult GetImage(
            string name,
            [FromQuery] int? width,
            [FromQuery] string? type)
        {
            if (string.Equals(name, "random", StringComparison.OrdinalIgnoreCase))
                return GetRandomImage(width, type);

            if (string.IsNullOrWhiteSpace(name) ||
                name.Contains("..") ||
                name.Contains("/") ||
                name.Contains("\\") ||
                !Regex.IsMatch(name, @"^[a-zA-Z0-9_\-.]+$"))
            {
                return BadRequest("Invalid image name.");
            }

            var safeName = Path.GetFileName(name);
            var baseName = Path.GetFileNameWithoutExtension(safeName);

            var basePath = GetImagesRoot();
            var sourceDir = Path.Combine(basePath, "Compiled");

            var sourcePath = Directory.EnumerateFiles(sourceDir, baseName + ".*")
                .FirstOrDefault(p => AllowedExts.Contains(Path.GetExtension(p)));

            if (sourcePath is null)
                return NotFound("Image not found.");

            return ServeImage(sourcePath, width, type);
        }

        private IActionResult ServeImage(string sourcePath, int? width, string? type)
        {
            var basePath = GetImagesRoot();
            var cacheDir = Path.Combine(basePath, "Cache");
            Directory.CreateDirectory(cacheDir);

            // decide output format from ?type= (defaults to source ext if absent)
            var requestedType = (type ?? Path.GetExtension(sourcePath).TrimStart('.')).ToLowerInvariant();
            var outExt = requestedType switch
            {
                "jpg" or "jpeg" => "jpg",
                "gif" => "gif",
                "bmp" => "bmp",
                _ => "png"
            };

            var contentType = outExt switch
            {
                "jpg" => "image/jpeg",
                "gif" => "image/gif",
                "bmp" => "image/bmp",
                _ => "image/png"
            };

            var baseName = Path.GetFileNameWithoutExtension(sourcePath);
            var cacheSubDir = Path.Combine(cacheDir, outExt);
            Directory.CreateDirectory(cacheSubDir);
            var widthPart = (width.HasValue && width.Value > 0) ? $"-w{width.Value}" : "-orig";
            var cachedPath = Path.Combine(cacheSubDir, $"{baseName}{widthPart}.{outExt}");

            var srcInfo = new FileInfo(sourcePath);
            var cacheInfo = new FileInfo(cachedPath);

            if (cacheInfo.Exists && cacheInfo.LastWriteTimeUtc >= srcInfo.LastWriteTimeUtc)
                return File(System.IO.File.OpenRead(cachedPath), contentType);

            using var srcStream = System.IO.File.OpenRead(sourcePath);
            using var image = SixLabors.ImageSharp.Image.Load(srcStream);

            if (width.HasValue && width.Value > 0 && width.Value < image.Width)
            {
                var newWidth = width.Value;
                var newHeight = (int)Math.Max(1, Math.Round(image.Height * (double)newWidth / image.Width));
                image.Mutate(x => x.Resize(newWidth, newHeight));
            }

            IImageEncoder encoder = outExt switch
            {
                "jpg" => new JpegEncoder { Quality = 85 },
                "gif" => new GifEncoder(),
                "bmp" => new BmpEncoder(),
                _ => new PngEncoder()
            };

            image.Save(cachedPath, encoder);
            return File(System.IO.File.OpenRead(cachedPath), contentType);
        }
    }
}

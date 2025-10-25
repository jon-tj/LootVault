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
    [ApiController]
    [Route("api/images")]
    public class ImageController : ControllerBase
    {
        private static string GetImagesRoot()
        {
            var fromEnv = Environment.GetEnvironmentVariable("CARD_IMAGES_PATH");
            return !string.IsNullOrWhiteSpace(fromEnv)
                ? fromEnv
                : Path.Combine(AppContext.BaseDirectory, "CardImages");
        }


        [HttpGet("{name}")]
        public IActionResult GetImage(
            string name,
            [FromQuery] int? width,
            [FromQuery] string? type)
        {
            // Validate the name string to ensure it is a safe, single filename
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
            var cacheDir = Path.Combine(basePath, "Cache");

            Directory.CreateDirectory(cacheDir);

            // find the source by base name, any supported extension
            var allowedExts = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                { ".png", ".jpg", ".jpeg", ".gif", ".bmp" };

            var sourcePath = Directory.EnumerateFiles(sourceDir, baseName + ".*")
                .FirstOrDefault(p => allowedExts.Contains(Path.GetExtension(p)));

            if (sourcePath is null)
                return NotFound("Image not found.");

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

            // "cache" name uses base + width + output ext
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
                "jpg" => new SixLabors.ImageSharp.Formats.Jpeg.JpegEncoder { Quality = 85 },
                "gif" => new SixLabors.ImageSharp.Formats.Gif.GifEncoder(),
                "bmp" => new SixLabors.ImageSharp.Formats.Bmp.BmpEncoder(),
                _ => new SixLabors.ImageSharp.Formats.Png.PngEncoder()
            };

            image.Save(cachedPath, encoder);
            return File(System.IO.File.OpenRead(cachedPath), contentType);
        }
    }
}

using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace LootVault.Controllers
{
    /// <summary>
    /// Provides a chat endpoint that communicates with Hugging Face AI models.
    /// </summary>
    [ApiController]
    [Route("api/huggingface")]
    public class HuggingFaceChatController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly string _hfToken;

        public HuggingFaceChatController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
            _hfToken = Environment.GetEnvironmentVariable("HUGGINGFACE_API_TOKEN") ?? "";
        }

        public class ChatRequest
        {
            public string Message { get; set; } = "";
        }

        public class HuggingFaceMessage
        {
            public string Role { get; set; } = "user"; // system, user, assistant
            public string Content { get; set; } = "";
        }

        public class HuggingFaceRequest
        {
            public string Model { get; set; } = "deepseek-ai/DeepSeek-R1:novita";
            public HuggingFaceMessage[] Messages { get; set; } = Array.Empty<HuggingFaceMessage>();
        }

        public class HuggingFaceChoice
        {
            public HuggingFaceMessage Message { get; set; } = new();
        }

        public class HuggingFaceResponse
        {
            public HuggingFaceChoice[] Choices { get; set; } = Array.Empty<HuggingFaceChoice>();
        }

        // POST /api/huggingface/chat
        /// <summary>
        /// Sends a message to the Hugging Face AI model and returns a generated response.
        /// </summary>
        /// <param name="request">The chat request containing the user message.</param>
        /// <returns>The AI-generated reply.</returns>
        [HttpPost("chat")]
        public async Task<IActionResult> Chat([FromBody] ChatRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Message))
                return BadRequest("Message is required.");

            if (string.IsNullOrEmpty(_hfToken))
                return StatusCode(500, "Hugging Face token is not configured.");

            try
            {
                var client = _httpClientFactory.CreateClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _hfToken);
                client.Timeout = TimeSpan.FromSeconds(60);

                var payload = new HuggingFaceRequest
                {
                    Messages = new[]
                    {
                        new HuggingFaceMessage { Role = "system", Content = "You are a helpful assistant for LootVault. Respond concisely and directly, preferably extremely short messages. Only answer questions related to e-commerce, selling, or site support. Ignore unrelated topics." },
                        new HuggingFaceMessage { Role = "user", Content = request.Message.Trim() }
                    }
                };

                var jsonPayload = JsonSerializer.Serialize(payload, new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase
                });

                var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");

                var response = await client.PostAsync(
                    "https://router.huggingface.co/v1/chat/completions",
                    content
                );

                var responseContent = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    // log the full HF response for debugging
                    Console.WriteLine("Hugging Face API error: " + responseContent);
                    return StatusCode((int)response.StatusCode, $"HF API call failed: {responseContent}");
                }

                var hfResponse = JsonSerializer.Deserialize<HuggingFaceResponse>(responseContent, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                var botReply = hfResponse?.Choices?.FirstOrDefault()?.Message?.Content ?? "No response generated.";
                botReply = Regex.Replace(botReply, "<think>.*?</think>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline).Trim();

                return Ok(new { reply = botReply });
            }
            catch (HttpRequestException ex)
            {
                return StatusCode(503, $"Service unavailable: {ex.Message}");
            }
            catch (TaskCanceledException)
            {
                return StatusCode(408, "Request timeout");
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }
    }
}

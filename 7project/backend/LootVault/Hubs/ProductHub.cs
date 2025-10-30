using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace LootVault.Hubs
{
    [AllowAnonymous]
    public class ProductHub : Hub
    {
        public override async Task OnConnectedAsync()
        {
            var user = Context.User;

            if (user?.IsInRole("Admin") == true)
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, "admins");
            }

            var userId = user?.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");
            }

            await base.OnConnectedAsync();
        }
    }

    public record ProductSlim(
        int Id,
        string Name,
        string Description,
        decimal Price,
        int Category,
        string? ImageUrl,
        decimal? CampaignPrice
    );

    public record ProductChanged(
        string Kind /* "added" | "updated" | "deleted" */,
        ProductSlim? Product,
        int? Id /* used for deleted */
    );
}

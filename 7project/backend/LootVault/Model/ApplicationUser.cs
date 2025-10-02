// Model/ApplicationUser.cs
using Microsoft.AspNetCore.Identity;

namespace LootVault.Model
{
    public class ApplicationUser : IdentityUser
    {
        // Add extra properties here if needed
        public string DisplayName { get; set; } = "";
    }
}

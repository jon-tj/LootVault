using Microsoft.AspNetCore.Identity;

namespace LootVault.Model;

public class User : IdentityUser
{
    // public string UserId { get; set; } = "";
    public Order Cart { get; set; } // Redundant field to quickly retrieve cart of a user
}
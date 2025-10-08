using Microsoft.AspNetCore.Identity;

namespace LootVault.Model;

public class User : IdentityUser
{
    // UserId, PasswordHash is inherited from IdentityUser
    public Order? Cart { get; set; } // Redundant field to quickly retrieve cart of a user
}
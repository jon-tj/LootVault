using Microsoft.AspNetCore.Identity;

namespace LootVault.Model;

public class User : IdentityUser
{
    public int? CartId { get; set; }
    public Order? Cart { get; set; } // Redundant field to quickly retrieve cart of a user
    public bool IsDemo { get; set; }
}

public enum UserRoles
{
    Admin,
    Moderator,
    Contributor,
    User,
    Guest
}
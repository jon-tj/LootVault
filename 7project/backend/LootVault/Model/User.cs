namespace LootVault.Model;

public class User : BaseEntity
{
    public string UserId { get; set; } = "";
    public Order Cart { get; set; } // Redundant field to quickly retrieve cart of a user
}
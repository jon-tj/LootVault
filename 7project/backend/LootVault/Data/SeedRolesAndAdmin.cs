using Microsoft.AspNetCore.Identity;
using LootVault.Model;

namespace LootVault.Data;

public static class SeedRolesAndAdmin
{
    private record UserCreateRequest
    {
        public string Email, Password;

        public UserCreateRequest(string email, string password)
        {
            Email = email;
            Password = password;
        }

        public UserRoles Role = UserRoles.Guest;
    }
    private static async Task CreateUser(UserCreateRequest userRequest, UserManager<User> userManager)
    {
        var user = await userManager.FindByEmailAsync(userRequest.Email);
        if (user is not null)
            return;
        // throw new ArgumentException($"User with email {userRequest.Email} already exists!");

        user = new User { UserName = userRequest.Email, Email = userRequest.Email };
        var result = await userManager.CreateAsync(user, userRequest.Password);
        if (!result.Succeeded)
            throw new Exception($"Failed to create user with role '{userRequest.Role}': {result.Errors}");

        try
        {
            await userManager.AddToRoleAsync(user, userRequest.Role.ToString());
        }
        catch (ArgumentException)
        {
            throw new ArgumentException($"Failed to create user with role '{userRequest.Role}'.");
        }
    }
    public static async Task Initialize(IServiceProvider serviceProvider)
    {
        // Create the user roles (Admin, Guest...)
        using (var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>())
        {
            foreach (var role in Enum.GetNames(typeof(UserRoles)))
                if (!await roleManager.RoleExistsAsync(role))
                    await roleManager.CreateAsync(new IdentityRole(role));
        }

        // Create example users
        using (var userManager = serviceProvider.GetRequiredService<UserManager<User>>())
        {
            await CreateUser(new("Admin69@lootvault.com", "Admin69@lootvault.com")
            {
                Role = UserRoles.Admin
            }, userManager);
            await CreateUser(new("PerBob69@PerBob.com", "PerBob69@PerBob.com")
            {
                Role = UserRoles.Guest
            }, userManager);
        }

    }
}

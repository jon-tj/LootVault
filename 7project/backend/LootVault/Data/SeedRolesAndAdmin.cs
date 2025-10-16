// Data/SeedRolesAndAdmin.cs
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Threading.Tasks;
using LootVault.Model;

namespace LootVault.Data
{
    public static class SeedRolesAndAdmin
    {
        public static async Task Initialize(IServiceProvider serviceProvider)
        {
            var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = serviceProvider.GetRequiredService<UserManager<User>>();

            // Roles
            string[] roles = new string[] { "Admin", "User" };
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                    await roleManager.CreateAsync(new IdentityRole(role));
            }

            async Task CreateUser(string email, string password, string role)
            {
                var user = await userManager.FindByEmailAsync(email);
                if (user == null)
                {
                    user = new User { UserName = email, Email = email };
                    var result = await userManager.CreateAsync(user, password);
                    if (!result.Succeeded)
                        throw new Exception("Failed to create admin user: " + string.Join(", ", result.Errors));
                    await userManager.AddToRoleAsync(user, role);
                }
            }

            await CreateUser("Admin69@lootvault.com", "Admin69@lootvault.com", "Admin");
            await CreateUser("PerBob69@PerBob.com", "PerBob69@PerBob.com", "");
        }
    }
}

using LootVault.Model;

namespace LootVault.Services
{
    public interface IUserService
    {
        Task<Result> Register(string email, string password);
        Task<Result> ValidateLogin(string email, string password);
        Task<User?> GetUserByEmail(string email);
        Task<User?> GetUserById(string userId);
    }
}

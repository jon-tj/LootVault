using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace LootVault.Data;

// This factory is used ONLY by dotnet ef tools
public class LootContextFactory : IDesignTimeDbContextFactory<LootContext>
{
    public LootContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<LootContext>();

        var dummyPgConn = "Host=localhost;Port=5432;Database=dummy;Username=dummy;Password=dummy";

        optionsBuilder.UseNpgsql(dummyPgConn, npgsql =>
            npgsql.EnableRetryOnFailure(maxRetryCount: 3));

        return new LootContext(optionsBuilder.Options);
    }
}

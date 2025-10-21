using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Npgsql;

namespace LootVault.Data
{
    // This factory is used ONLY by dotnet ef tools
    public class LootContextFactory : IDesignTimeDbContextFactory<LootContext>
    {
        public LootContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<LootContext>();
            var postgresConn = "Host=localhost;Port=5432;Database=lootvault;Username=postgres;Password=postgres";
            var sqliteConn = "Data Source=data.db";

            try
            {
                // Try to open a test connection to Postgres
                using (var conn = new NpgsqlConnection(postgresConn))
                {
                    conn.Open(); // will throw if not available
                }

                Console.WriteLine("✅ Using PostgreSQL database.");
                optionsBuilder.UseNpgsql(postgresConn, npgsql =>
                    npgsql.EnableRetryOnFailure(maxRetryCount: 3));
            }
            catch (Exception ex)
            {
                Console.WriteLine("⚠️ PostgreSQL unavailable, falling back to SQLite.");
                Console.WriteLine($"Reason: {ex.Message}");
                optionsBuilder.UseSqlite(sqliteConn);
            }

            return new LootContext(optionsBuilder.Options);
        }
    }
}

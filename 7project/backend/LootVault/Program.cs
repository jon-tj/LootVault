using LootVault.Data;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers(); // For APIs
// builder.Services.AddRazorPages(); // dont think we need this.

builder.Services.AddDbContext<ProductContext>(options =>
{
    try
    {
        options.UseNpgsql(builder.Configuration.GetConnectionString("PostgresConnection"));
        // Optional: test connection immediately
        using var scope = builder.Services.BuildServiceProvider().CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ProductContext>();
        context.Database.CanConnect(); // Throws if Postgres is down
    }
    catch (Exception)
    {
        options.UseSqlite(builder.Configuration.GetConnectionString("LocalConnection")); // Fallback to local SQLite
    }
});

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()   // during dev; in prod, set frontend URL
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Configure Redis for session state management
var redisConnection = builder.Configuration.GetConnectionString("Redis");

if (!string.IsNullOrWhiteSpace(redisConnection))
{
    // Use Redis distributed cache
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redisConnection;
        options.InstanceName = "LootVaultSession_";
    });
}
else
{
    // Fall back to in-memory cache for dev/local
    builder.Services.AddDistributedMemoryCache();
}

builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(30); // Set session timeout
    options.Cookie.HttpOnly = true; // Mitigate XSS
    options.Cookie.IsEssential = true; // Ensure cookie is always sent
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseRouting();
app.UseSession(); // <-- Enable saving user sessions in Redis cache
app.UseCors();  // enable CORS so React can call APIs
app.UseAuthorization();

app.MapControllers(); // MAP API controllers

// Not sure if we need this exactly.
// app.MapStaticAssets();
// app.MapRazorPages()
//    .WithStaticAssets();

app.Run();

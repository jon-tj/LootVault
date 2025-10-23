using LootVault.Data;
using LootVault.Services;
using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Net.Http.Headers;
using Prometheus;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Stripe;

#region Setup Stripe

var builder = WebApplication.CreateBuilder(args);

StripeConfiguration.ApiKey = Environment.GetEnvironmentVariable("STRIPE_SECRET_KEY") ?? builder.Configuration.GetValue<string>("Stripe:SecretKey");

#endregion

#region Setup email services - Mailgun, Gmail

builder.Services.AddControllersWithViews();
builder.Services.AddHttpClient("Mailgun", client =>
{
    // Grab values from the configuration
    var apiKey = Environment.GetEnvironmentVariable("MAILGUN_API_KEY") ?? builder.Configuration.GetValue<string>("Mailgun:ApiKey");
    var base64Auth = Convert.ToBase64String(Encoding.ASCII.GetBytes($"api:{apiKey}"));
    var domain = Environment.GetEnvironmentVariable("MAILGUN_DOMAIN") ?? builder.Configuration.GetValue<string>("Mailgun:Domain");

    // Set default values on the HttpClient
    if (!string.IsNullOrWhiteSpace(domain) && !domain.StartsWith("change_me")) client.BaseAddress = new Uri($"https://api.mailgun.net/v3/{domain}/messages");
    if (!string.IsNullOrWhiteSpace(base64Auth) && !base64Auth.StartsWith("change_me")) client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", base64Auth);
});

builder.Services.AddSingleton<MailgunTransport>();
builder.Services.AddSingleton<GmailTransport>();
builder.Services.AddScoped<IEmailService, EmailService>();
#endregion


builder.Services.AddScoped<LootVault.Services.ProductService>();
builder.Services.AddScoped<CampaignService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<OrderService>();
// Add services to the container.
builder.Services.AddControllers(); // For APIs

#region  Setup database - postgres, sqlite

// Load Postgres connection details from environment variables
string? pgHost = Environment.GetEnvironmentVariable("POSTGRES_HOST");
string? pgPort = Environment.GetEnvironmentVariable("POSTGRES_PORT");
string? pgUser = Environment.GetEnvironmentVariable("POSTGRES_USER");
string? pgPass = Environment.GetEnvironmentVariable("POSTGRES_PASSWORD");
string? pgDb = !builder.Environment.IsDevelopment() ? Environment.GetEnvironmentVariable("POSTGRES_DB") : Environment.GetEnvironmentVariable("POSTGRES_DEV_DB");
// -----------------------------------------------------------

string sqliteConn = builder.Configuration.GetConnectionString("LocalConnection") ?? "Data Source=data.db";

bool usePostgres = !string.IsNullOrEmpty(pgHost) && !string.IsNullOrEmpty(pgUser) && !string.IsNullOrEmpty(pgPass) && !string.IsNullOrEmpty(pgDb);

string? pgConn = usePostgres ? $"Host={pgHost};Port={pgPort ?? "5432"};Database={pgDb};Username={pgUser};Password={pgPass}" : null;

if (usePostgres) {
    Console.WriteLine("> postgresql connection details provided.");
} else {
    Console.WriteLine("> postgresql connection details not fully provided. Falling back to SQLite.");
}

builder.Services.AddDbContext<LootContext>(options =>
{
    if (usePostgres) {
        options.UseNpgsql(pgConn!, npgsql => npgsql.EnableRetryOnFailure(maxRetryCount: 3))
            .EnableDetailedErrors()
            .EnableSensitiveDataLogging(); // only in dev
    } else {
        options.UseSqlite(sqliteConn);
        Console.WriteLine("> using SQLite database.");
    }
});
#endregion

#region  Setup search algorithms
builder.Services.AddSingleton<IEntitySearchAlgorithm<LootVault.Model.Product>, DefaultEntitySearchAlgorithm<LootVault.Model.Product>>();
builder.Services.AddSingleton<IEntitySearchAlgorithm<LootVault.Model.Campaign>, DefaultEntitySearchAlgorithm<LootVault.Model.Campaign>>();
#endregion

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              //.AllowAnyOrigin()   // during dev; in prod, set frontend URL
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // required for cookies/auth
    });
});

#region Setup Auth - Identity, JWT
builder.Services.AddIdentity<User, IdentityRole>()
    .AddEntityFrameworkStores<LootContext>()
    .AddDefaultTokenProviders();


var jwtKey = Environment.GetEnvironmentVariable("JWT_SECRET") ?? builder.Configuration.GetValue<string>("Jwt:Key") ?? "supersecretkey_for_dev_only_replace_in_prod_bro_bro";
var jwtIssuer = builder.Configuration.GetValue<string>("Jwt:Issuer");
var jwtAudience = builder.Configuration.GetValue<string>("Jwt:Audience");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    // create symmetric key, signing, issuer, audience; or use IdentityServer
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireAdmin", policy => policy.RequireRole("Admin"));
});
#endregion

#region Setup session management - Redis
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
#endregion

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseRouting();
app.UseSession(); // <-- Enable saving user sessions in Redis cache
app.UseCors();  // enable CORS so React can call APIs, must be called before auth and authorization
app.UseAuthentication();
app.UseAuthorization();


#region Setup metrics - Prometheus
app.UseMetricServer();
app.UseHttpMetrics(options =>
{
    options.AddCustomLabel("route", ctx =>
        (ctx.GetEndpoint() as RouteEndpoint)?.RoutePattern?.RawText
        ?? ctx.Request.Path.Value
        ?? "unknown");
});

// Prometheus metrics endpoint
app.MapMetrics();
#endregion

app.MapControllers(); // MAP API controllers

var autoMigrate = (Environment.GetEnvironmentVariable("AUTO_MIGRATE") ?? "0") == "1";

// Seed roles and admin
// using (var scope = app.Services.CreateScope())
// {
//     var services = scope.ServiceProvider;

//     await SeedRolesAndAdmin.Initialize(services);
// }

_ = Task.Run(async () =>
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<LootContext>();

    try {
        if (autoMigrate)
        {
            Console.WriteLine("Applying database migrations...");
            await db.Database.MigrateAsync();
            Console.WriteLine("Database migrations applied successfully.");
        } else {
            await db.Database.EnsureCreatedAsync();
            Console.WriteLine("Database ensured created.");
        }

        if (await db.Database.CanConnectAsync())
        {
            await SeedRolesAndAdmin.Initialize(scope.ServiceProvider);
            Console.WriteLine("Seeded roles and admin user.");
        } else {
            Console.WriteLine("Unable to connect to the database. Skipping seeding.");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"An error occurred while migrating the database: {ex.Message}");
    }
});

// Not sure if we need this exactly.
// app.MapStaticAssets();
// app.MapRazorPages()
//    .WithStaticAssets();

// health check
app.MapGet("/api/health", () => Results.Ok("Healthy"));

app.Run();
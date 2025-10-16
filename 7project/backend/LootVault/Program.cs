using LootVault.Data;
using LootVault.Services;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using LootVault.Model;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Net.Http.Headers;
using Prometheus;
using Microsoft.AspNetCore.Routing;
using Npgsql;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql.Internal;


var builder = WebApplication.CreateBuilder(args);

/*
----------------------------------------------------
====        Mail setup - Mailgun, Gmail         ====
----------------------------------------------------
*/

builder.Services.AddControllersWithViews();
builder.Services.AddHttpClient("Mailgun", client =>
{
    // Grab values from the configuration
    var apiKey = builder.Configuration.GetValue<string>("Mailgun:ApiKey");
    var base64Auth = Convert.ToBase64String(Encoding.ASCII.GetBytes($"api:{apiKey}"));
    var domain = builder.Configuration.GetValue<string>("Mailgun:Domain");

    // Set default values on the HttpClient
    if (!string.IsNullOrWhiteSpace(domain) && !domain.StartsWith("change_me")) client.BaseAddress = new Uri($"https://api.mailgun.net/v3/{domain}/messages");
    if (!string.IsNullOrWhiteSpace(base64Auth) && !base64Auth.StartsWith("change_me")) client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", base64Auth);
});

builder.Services.AddSingleton<MailgunTransport>();
builder.Services.AddSingleton<GmailTransport>();
builder.Services.AddScoped<IEmailService, EmailService>();
/*
----------------------------------------------------
====              End Mail setup                ====
----------------------------------------------------
*/


builder.Services.AddScoped<ProductService>();
builder.Services.AddScoped<CampaignService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<OrderService>();
// Add services to the container.
builder.Services.AddControllers(); // For APIs

/*
----------------------------------------------------
==== Database setup - either Postgres or SQLite ====
----------------------------------------------------
*/


// Load Postgres connection details from environment variables
string? pgHost = Environment.GetEnvironmentVariable("POSTGRES_HOST");
string? pgPort = Environment.GetEnvironmentVariable("POSTGRES_PORT");
string? pgUser = Environment.GetEnvironmentVariable("POSTGRES_USER");
string? pgPass = Environment.GetEnvironmentVariable("POSTGRES_PASSWORD");
string? pgDb = !builder.Environment.IsDevelopment() ? Environment.GetEnvironmentVariable("POSTGRES_DB") : Environment.GetEnvironmentVariable("POSTGRES_DEV_DB");
// -----------------------------------------------------------

string? sqliteConn = builder.Configuration.GetConnectionString("LocalConnection") ?? "Data Source=data.db";

string? temp_pgConn = null;
string? pgConn = null;

if (!string.IsNullOrEmpty(pgHost) && !string.IsNullOrEmpty(pgUser) && !string.IsNullOrEmpty(pgPass) && !string.IsNullOrEmpty(pgDb)) temp_pgConn = $"Host={pgHost};Port={pgPort ?? "5432"};Database={pgDb};Username={pgUser};Password={pgPass}";

bool usePostgres = false;

if (!string.IsNullOrWhiteSpace(temp_pgConn)) {
    try {
        Console.WriteLine("> postgresql: connection and migration test");
        var opt = new DbContextOptionsBuilder<LootContext>()
            .UseNpgsql(temp_pgConn, npgsql => npgsql.EnableRetryOnFailure(maxRetryCount: 3))
            .ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning))
            .Options;

        using var testCtx = new LootContext(opt);

        // this will connect and apply any migrations
        testCtx.Database.Migrate();

        Console.WriteLine("> postgresql succeeded (migrated).");
        pgConn = temp_pgConn;
        usePostgres = true;
    } catch (Exception ex) {
        Console.WriteLine($"> postgresql failed: {ex.Message}");
    }
} else {
    Console.WriteLine("> postgresql connection details not fully provided. Falling back to SQLite.");
}

builder.Services.AddDbContext<LootContext>(options =>
{
    if (usePostgres)
    {
        options.UseNpgsql(pgConn!, npgsql => npgsql.EnableRetryOnFailure(maxRetryCount: 3));
    } else {
        options.UseSqlite(sqliteConn);
        Console.WriteLine("> using SQLite database.");
    }
});

// builder.Services.AddDbContext<LootContext>(options =>
//     options.UseSqlite(builder.Configuration.GetConnectionString("LocalConnection")));

// builder.Services.AddDbContext<ApplicationDbContext>(options =>
//     options.UseSqlite(builder.Configuration.GetConnectionString("LocalConnection")));


/*
----------------------------------------------------
====           End Database setup             ======
----------------------------------------------------
*/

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

/*
----------------------------------------------------
====           Identity setup                   ====
----------------------------------------------------
*/

builder.Services.AddIdentity<User, IdentityRole>()
    .AddEntityFrameworkStores<LootContext>()
    .AddDefaultTokenProviders();


var jwtKey = builder.Configuration.GetValue<string>("Jwt:Key") ?? "supersecretkey_for_dev_only_replace_in_prod_bro_bro";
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

/*
----------------------------------------------------
====         End Identity setup                ====
----------------------------------------------------
*/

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
    app.UseHttpsRedirection();
}

app.UseMetricServer();
app.UseHttpMetrics(options =>
{
    options.AddCustomLabel("route", ctx =>
        (ctx.GetEndpoint() as RouteEndpoint)?.RoutePattern?.RawText
        ?? ctx.Request.Path.Value
        ?? "unknown");
});

app.UseRouting();
app.UseSession(); // <-- Enable saving user sessions in Redis cache
app.UseCors();  // enable CORS so React can call APIs, must be called before auth and authorization
app.UseAuthentication();
app.UseAuthorization();


app.MapControllers(); // MAP API controllers

// Seed roles and admin
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;

    await SeedRolesAndAdmin.Initialize(services);
}

// Not sure if we need this exactly.
// app.MapStaticAssets();
// app.MapRazorPages()
//    .WithStaticAssets();

// health check
app.MapGet("/api/health", () => Results.Ok("Healthy"));

// Prometheus metrics endpoint
app.MapMetrics();

app.Run();
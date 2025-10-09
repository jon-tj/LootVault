using LootVault.Data;
using LootVault.Services;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Net.Http.Headers;
using Prometheus;
using Microsoft.AspNetCore.Routing;


var builder = WebApplication.CreateBuilder(args);

// Mailgun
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
// End Mailgun


builder.Services.AddScoped<ProductService>();
builder.Services.AddScoped<CampaignService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<OrderService>();
// Add services to the container.
builder.Services.AddControllers(); // For APIs

builder.Services.AddDbContext<LootContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("LocalConnection")));

// builder.Services.AddDbContext<ApplicationDbContext>(options =>
//     options.UseSqlite(builder.Configuration.GetConnectionString("LocalConnection")));


builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()   // during dev; in prod, set frontend URL
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddIdentity<User, IdentityRole>()
    .AddEntityFrameworkStores<LootContext>()
    .AddDefaultTokenProviders();


var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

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
app.UseCors();  // enable CORS so React can call APIs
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
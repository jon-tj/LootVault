using LootVault.Data;
using LootVault.Services;
using LootVault.Services.Email;
using Microsoft.EntityFrameworkCore;
using LootVault.Model;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Net.Http.Headers;
using System.Text.Json.Serialization;
using Prometheus;
using Stripe;
using Serilog.Events;
using Serilog;
using Microsoft.AspNetCore.HttpOverrides;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using LootVault.Monitoring;


var builder = WebApplication.CreateBuilder(args);

string RouteLabel(HttpContext ctx) =>
    (ctx.GetEndpoint() as RouteEndpoint)?.RoutePattern?.RawText
    ?? ctx.Request.Path.Value
    ?? "unknown";

#region Setup Swagger

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "LootVault API", Version = "v1" });

    var securityScheme = new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter: Bearer {JWT}",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = JwtBearerDefaults.AuthenticationScheme,
        BearerFormat = "JWT",
        Reference = new Microsoft.OpenApi.Models.OpenApiReference
        {
            Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
            Id = JwtBearerDefaults.AuthenticationScheme
        }
    };
    c.AddSecurityDefinition(JwtBearerDefaults.AuthenticationScheme, securityScheme);
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        { securityScheme, Array.Empty<string>() }
    });

    var xml = $"{System.Reflection.Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xml);
    if (System.IO.File.Exists(xmlPath)) c.IncludeXmlComments(xmlPath);
});

#endregion

#region Setup Logging

var log_path = Environment.GetEnvironmentVariable("LOG_PATH") ?? "logs";
var log_level = Environment.GetEnvironmentVariable("LOG_LEVEL") ?? "Information";
int log_retain_days = int.TryParse(Environment.GetEnvironmentVariable("LOG_RETAIN_DAYS"), out var days) ? days : 31;

if (!Enum.TryParse<LogEventLevel>(log_level, true, out var logLevel)) logLevel = LogEventLevel.Information;

Directory.CreateDirectory(log_path);

Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Is(logLevel)
    .Enrich.FromLogContext()
    .WriteTo.Async(a => a.Console(
        outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}"
    ))
    .WriteTo.Async(a => a.File(
        path: Path.Combine(log_path, "log-.txt"),
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: log_retain_days,
        rollOnFileSizeLimit: false,
        shared: true
    )).CreateLogger();


builder.Host.UseSerilog();

#endregion


#region Setup Stripe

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


builder.Services.AddScoped<IProductService, LootVault.Services.ProductService>();
builder.Services.AddScoped<CampaignService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<LootVault.Services.ReviewService>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICampaignService, CampaignService>();
builder.Services.AddScoped<IReviewService, LootVault.Services.ReviewService>();
// Add services to the container.
builder.Services.AddControllers().AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter())); // For APIs
builder.Services.AddSignalR();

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

if (usePostgres)
{
    Log.Information("> postgresql connection details provided.");
}
else
{
    Log.Warning("> postgresql connection details not fully provided. Falling back to SQLite.");
}

builder.Services.AddDbContext<LootContext>(options =>
{
    if (usePostgres)
    {
        options.UseNpgsql(pgConn!, npgsql => npgsql.EnableRetryOnFailure(maxRetryCount: 3))
            .EnableDetailedErrors();

        if (Environment.GetEnvironmentVariable("LOG_SENSITIVE_DATA") == "1")
        {
            options.EnableSensitiveDataLogging();
        }
    }
    else
    {
        options.UseSqlite(sqliteConn);
        Log.Information("> using SQLite database.");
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

builder.Services.Configure<DataProtectionTokenProviderOptions>(options =>
{
    options.TokenLifespan = TimeSpan.FromHours(1);
});


var jwtKey = Environment.GetEnvironmentVariable("JWT_Secret") ?? builder.Configuration.GetValue<string>("Jwt:Key") ?? "supersecretkey_for_dev_only_replace_in_prod_bro_bro";
var jwtIssuer = builder.Configuration.GetValue<string>("Jwt:Issuer");
var jwtAudience = builder.Configuration.GetValue<string>("Jwt:Audience");

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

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
        ValidateIssuer = !string.IsNullOrWhiteSpace(jwtIssuer),
        ValidateAudience = !string.IsNullOrWhiteSpace(jwtAudience),
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        RoleClaimType = ClaimTypes.Role,
        NameClaimType = JwtRegisteredClaimNames.Sub
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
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
    try
    {
        // Use Redis distributed cache
        builder.Services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = redisConnection;
            options.InstanceName = "LootVaultSession_";
        });

        // builder.Services.AddSignalR().AddStackExchangeRedis(redisConnection, options =>
        // {
        //     options.Configuration.ChannelPrefix = "LootVaultSignalR";
        // });
    }
    catch
    {
        Log.Warning("Redis unavailable; using in-memory cache");
        builder.Services.AddDistributedMemoryCache();
    }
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

#region Configuration for Images

var imagesRoot = Environment.GetEnvironmentVariable("CARD_IMAGES_PATH") ?? Path.Combine(AppContext.BaseDirectory, "CardImages");
Directory.CreateDirectory(Path.Combine(imagesRoot, "Compiled"));
Directory.CreateDirectory(Path.Combine(imagesRoot, "Cache"));

#endregion

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

var useHTTPS = (Environment.GetEnvironmentVariable("USE_HTTPS_REDIRECT") ?? "1") == "1";
if (useHTTPS || !app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// Setup Serilog request logging
app.UseSerilogRequestLogging(options =>
{
    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms  [ {UserAgent} from {ClientIP} ]";

    options.GetLevel = (httpContext, elapsed, ex) =>
    ex != null || httpContext.Response.StatusCode >= 500
            ? LogEventLevel.Error
            : LogEventLevel.Information;

    options.EnrichDiagnosticContext = (diagnostics, httpContext) =>
    {
        diagnostics.Set("RequestHost", httpContext.Request.Host.Value ?? "unknown");
        diagnostics.Set("UserAgent", httpContext.Request.Headers["User-Agent"].ToString() ?? "unknown");
        diagnostics.Set("ClientIP", httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown");
    };
});

app.UseRouting();
app.UseSession(); // <-- Enable saving user sessions in Redis cache
app.UseCors();  // enable CORS so React can call APIs, must be called before auth and authorization
app.UseAuthentication();
app.UseAuthorization();

#region Setup metrics - Prometheus
var metricsEnabled = (Environment.GetEnvironmentVariable("METRICS_ENABLED") ?? "1") == "1";

if (metricsEnabled)
{
    app.Use(async (ctx, next) =>
    {
        try
        {
            await next();
        }
        catch (Exception ex)
        {
            var route = RouteLabel(ctx).ToLowerInvariant();
            AppMetrics.UnhandledExceptionsTotal.WithLabels(route, ex.GetType().Name).Inc();
            throw;
        }
        finally
        {
            var route = RouteLabel(ctx).ToLowerInvariant();
            var method = ctx.Request.Method;
            var code = (ctx.Response?.StatusCode ?? 0).ToString();
            AppMetrics.HttpRequestsTotal.WithLabels(route, method, code).Inc();
        }
    });

    app.UseHttpMetrics(options =>
    {
        options.AddCustomLabel("route", ctx => (ctx.GetEndpoint() as RouteEndpoint)?.RoutePattern?.RawText ?? ctx.Request.Path.Value ?? "unknown");
    });

    // Prometheus metrics endpoint
    app.MapMetrics();
}
#endregion

#region Swagger middleware

app.UseWhen(ctx => ctx.Request.Path.StartsWithSegments("/swagger"), // /swagger/v1/swagger.json
    admin =>
    {
        admin.Use(async (context, next) =>
        {
            var user = context.User;
            if (user?.Identity?.IsAuthenticated == true && user.IsInRole("Admin"))
            {
                await next();
            }
            else
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            }
        });
    });

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "LootVault API v1");
    c.RoutePrefix = "swagger";
});

#endregion

app.MapControllers(); // MAP API controllers

#region SignalR middleware

app.MapHub<LootVault.Hubs.ProductHub>("/hubs/products");

#endregion

var autoMigrate = (Environment.GetEnvironmentVariable("AUTO_MIGRATE") ?? "0") == "1";

_ = Task.Run(async () =>
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<LootContext>();

    try
    {
        var pending = await db.Database.GetPendingMigrationsAsync();
        if (autoMigrate && pending.Any())
        {
            Log.Information("Applying database migrations...");
            await db.Database.MigrateAsync();
            Log.Information("Database migrations applied successfully.");
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
            Log.Information("Database ensured created.");
        }

        if (await db.Database.CanConnectAsync())
        {
            await SeedRolesAndAdmin.Initialize(scope.ServiceProvider);
            Log.Information("Seeded roles and admin user.");

            var campaignsExist = await db.Campaigns.AnyAsync();
            if (campaignsExist)
            {
                var campaignSvc = scope.ServiceProvider.GetRequiredService<CampaignService>();
                await campaignSvc.RecomputeAllProductsNowAsync();
                Log.Information("backfilled product campaign price for all products.");
            }
        }
        else
        {
            Log.Warning("Unable to connect to the database. Skipping seeding.");
        }
    }
    catch (Exception ex)
    {
        Log.Error($"An error occurred while migrating the database: {ex.Message}");
    }
});

// Not sure if we need this exactly.
// app.MapStaticAssets();
// app.MapRazorPages()
//    .WithStaticAssets();

// health check
app.MapGet("/api/health", () => Results.Ok("Healthy"))
   .WithName("HealthCheck")
   .WithTags("Monitoring")
   .WithSummary("Returns the health status of the API.")
   .WithDescription("Simple health check endpoint to verify that the API is running.")
   .Produces(200, typeof(string));

app.Run();
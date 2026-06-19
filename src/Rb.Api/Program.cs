using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Rb.Api.Auth;
using Rb.Api.Billing;
using Rb.Api.Services.Admin;
using Rb.Core.Auth;
using Rb.Core.Billing;
using Rb.Data;

var builder = WebApplication.CreateBuilder(args);

const string DevCorsPolicy = "dev-frontend";

// --- Persistence ---
var connectionString = builder.Configuration.GetConnectionString("ResumeDb")
    ?? "Host=localhost;Port=5433;Database=resumebuilder;Username=resumebuilder;Password=ResumeDev123!";
builder.Services.AddDbContext<ResumeDbContext>(opt => opt.UseNpgsql(connectionString));

// --- Auth ---
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
if (string.IsNullOrWhiteSpace(jwt.Secret))
    jwt.Secret = "dev-only-insecure-secret-change-me-0123456789abcdef"; // dev fallback
// The fallback above only touches the local `jwt`; push it into IOptions so the admin token signer
// (which reads IOptions<JwtOptions>) uses the SAME key the bearer middleware validates with.
builder.Services.Configure<JwtOptions>(o => { if (string.IsNullOrWhiteSpace(o.Secret)) o.Secret = jwt.Secret; });

builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<IJwtTokenService, JwtTokenService>();
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddScoped<Rb.Core.Resume.IResumeService, Rb.Data.ResumeService>();
builder.Services.AddSingleton<Rb.Core.Resume.IPdfRenderer>(_ => new Rb.Api.Pdf.PlaywrightPdfRenderer());

// --- Billing / payments ---
builder.Services.Configure<BillingOptions>(builder.Configuration.GetSection(BillingOptions.SectionName));
builder.Services.Configure<MollieOptions>(builder.Configuration.GetSection(MollieOptions.SectionName));
builder.Services.AddScoped<IEntitlementService, Rb.Data.Billing.EntitlementService>();
builder.Services.AddScoped<IPaymentReturnUrlValidator, PaymentReturnUrlValidator>();
builder.Services.AddScoped<IPaymentProvider, MolliePaymentProvider>(); // swap to a Stripe provider here later

// --- AI (Claude) ---
builder.Services.Configure<Rb.Api.Ai.AnthropicOptions>(
    builder.Configuration.GetSection(Rb.Api.Ai.AnthropicOptions.SectionName));
builder.Services.AddSingleton<Rb.Core.Ai.IClaudeClient, Rb.Api.Ai.AnthropicClaudeClient>(); // infra, like IPdfRenderer
builder.Services.AddScoped<Rb.Core.Ai.IAiResumeService, Rb.Data.Ai.AiResumeService>();        // data-backed, like IResumeService

// --- Admin panel (separate "system admin": config creds + SystemAdmin-policy JWT, not a real user) ---
builder.Services.AddAdminServices();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Keep claim types verbatim ("sub", "role", ...) instead of mapping them to long schema URIs,
        // so ICurrentUser can read "sub" and the SystemAdmin policy can match the "role" claim.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            RoleClaimType = "role",
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Secret)),
        };
        // Allow the token via ?token= for direct browser navigations (PDF link / iframe).
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = ctx =>
            {
                if (string.IsNullOrEmpty(ctx.Token) && ctx.Request.Query.TryGetValue("token", out var t))
                    ctx.Token = t;
                return Task.CompletedTask;
            },
        };
    });
builder.Services.AddAuthorization(options =>
{
    // System-admin panel endpoints require a JWT minted by AdminAuthService (role=SystemAdmin claim).
    options.AddPolicy("SystemAdmin", policy => policy.RequireClaim("role", "SystemAdmin"));
});

// Rate-limit PDF export (Chromium is expensive): 10 / minute, partitioned per user (or IP).
builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy("pdf", httpContext =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.User.Identity?.Name
                ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "anon",
            factory: _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
            }));

    // AI calls hit the paid Anthropic API: 20 / minute, partitioned per user (or IP).
    options.AddPolicy("ai", httpContext =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.User.Identity?.Name
                ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "anon",
            factory: _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
            }));

    // Admin login: 5 attempts / minute per IP to blunt brute-forcing the single admin credential.
    options.AddPolicy("admin-login", httpContext =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "anon",
            factory: _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
            }));
});

// --- MVC + Swagger ---
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy(DevCorsPolicy, policy =>
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174") // webapp + admin SPA
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors(DevCorsPolicy);
}

// Apply migrations + seed system templates on startup (dev convenience; in prod the Migrator runs).
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ResumeDbContext>();
    await db.Database.MigrateAsync();
    await Rb.Data.DbSeeder.SeedAsync(db);

    if (app.Environment.IsDevelopment())
    {
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        await Rb.Api.DevDataSeeder.SeedAsync(db, hasher);
    }
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapControllers();

app.Run();

public partial class Program { } // for potential integration tests

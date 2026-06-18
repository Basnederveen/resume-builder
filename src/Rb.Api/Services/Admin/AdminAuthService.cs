using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Rb.Api.Auth;
using Rb.Core.Auth;

namespace Rb.Api.Services.Admin;

/// <summary>
/// Authenticates the single "system admin" operator. This is NOT a regular <c>User</c>: credentials come
/// from <c>Admin:Username</c> / <c>Admin:PasswordHash</c> (BCrypt) and the issued JWT carries a
/// <c>role=SystemAdmin</c> claim, signed with the same key the bearer middleware validates against.
/// </summary>
public sealed class AdminAuthService(
    IOptions<JwtOptions> jwtOptions,
    IPasswordHasher passwordHasher,
    IConfiguration configuration,
    ILogger<AdminAuthService> logger) : IAdminAuthService
{
    private const int TokenLifetimeHours = 1;
    private readonly JwtOptions _jwt = jwtOptions.Value;

    public AdminAuthResult? ValidateCredentials(string username, string password)
    {
        var configuredUsername = configuration["Admin:Username"];
        var configuredPasswordHash = configuration["Admin:PasswordHash"];

        if (string.IsNullOrEmpty(configuredUsername) || string.IsNullOrEmpty(configuredPasswordHash))
        {
            logger.LogError("Admin credentials not configured. Set Admin:Username and Admin:PasswordHash.");
            return null;
        }

        if (!string.Equals(username, configuredUsername, StringComparison.OrdinalIgnoreCase))
        {
            logger.LogWarning("Admin login failed: invalid username '{Username}'", username);
            return null;
        }

        if (!passwordHasher.Verify(password, configuredPasswordHash))
        {
            logger.LogWarning("Admin login failed: invalid password for username '{Username}'", username);
            return null;
        }

        logger.LogInformation("Admin login successful for '{Username}'", username);

        var expiresAt = DateTime.UtcNow.AddHours(TokenLifetimeHours);
        return new AdminAuthResult { Token = GenerateToken(expiresAt), ExpiresAt = expiresAt };
    }

    private string GenerateToken(DateTime expiresAt)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, "system-admin"),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new("role", "SystemAdmin"),
        };

        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

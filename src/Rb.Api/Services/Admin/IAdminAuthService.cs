namespace Rb.Api.Services.Admin;

public interface IAdminAuthService
{
    /// <summary>Validates the configured system-admin credentials and, on success, mints a SystemAdmin JWT.</summary>
    AdminAuthResult? ValidateCredentials(string username, string password);
}

public sealed class AdminAuthResult
{
    public required string Token { get; init; }
    public required DateTime ExpiresAt { get; init; }
}

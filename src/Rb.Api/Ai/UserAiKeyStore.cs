using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Rb.Core.Ai;
using Rb.Data;

namespace Rb.Api.Ai;

/// Stores each user's Anthropic API key encrypted at rest using ASP.NET Core Data Protection.
/// The ciphertext lives in Users.AnthropicApiKeyEncrypted; plaintext is only ever held transiently
/// to make that user's Claude call. (Rotating the Data Protection keys invalidates stored ciphertext,
/// in which case affected users simply re-enter their key.)
public sealed class UserAiKeyStore : IUserAiKeyStore
{
    private const string Purpose = "AnthropicApiKey";

    private readonly ResumeDbContext _db;
    private readonly IDataProtector _protector;

    public UserAiKeyStore(ResumeDbContext db, IDataProtectionProvider dp)
    {
        _db = db;
        _protector = dp.CreateProtector(Purpose);
    }

    public async Task<string?> GetKeyAsync(Guid userId, CancellationToken ct = default)
    {
        var enc = await _db.Users.Where(u => u.Id == userId)
            .Select(u => u.AnthropicApiKeyEncrypted)
            .FirstOrDefaultAsync(ct);
        if (string.IsNullOrEmpty(enc)) return null;
        try { return _protector.Unprotect(enc); }
        catch { return null; } // unreadable (e.g. rotated keys) → treat as "not set"
    }

    public Task<bool> HasKeyAsync(Guid userId, CancellationToken ct = default) =>
        _db.Users.AnyAsync(u => u.Id == userId && u.AnthropicApiKeyEncrypted != null, ct);

    public async Task SetKeyAsync(Guid userId, string apiKey, CancellationToken ct = default)
    {
        var enc = _protector.Protect(apiKey);
        await _db.Users.Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AnthropicApiKeyEncrypted, enc), ct);
    }

    public async Task ClearKeyAsync(Guid userId, CancellationToken ct = default) =>
        await _db.Users.Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AnthropicApiKeyEncrypted, (string?)null), ct);
}

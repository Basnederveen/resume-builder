using Microsoft.EntityFrameworkCore;
using Rb.Core.Billing;

namespace Rb.Data.Billing;

public sealed class EntitlementService(ResumeDbContext db) : IEntitlementService
{
    public async Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default)
    {
        var credits = await db.Users
            .Where(u => u.Id == userId)
            .Select(u => (int?)u.AiCreditsBalance)
            .FirstOrDefaultAsync(ct);

        return new EntitlementStatus(credits ?? 0);
    }

    public async Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default) =>
        await db.Users.AnyAsync(u => u.Id == userId && u.AiCreditsBalance > 0, ct);

    public async Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default)
    {
        // Atomic single-credit decrement; the WHERE guard makes concurrent spends race-safe.
        var rows = await db.Users
            .Where(u => u.Id == userId && u.AiCreditsBalance > 0)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance - 1), ct);

        return rows == 1;
    }

    public async Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default)
    {
        if (credits <= 0) return;
        await db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance + credits), ct);
    }
}

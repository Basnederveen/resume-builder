using Microsoft.EntityFrameworkCore;
using Rb.Core.Billing;
using Rb.Core.Entities.Billing;

namespace Rb.Data.Billing;

public sealed class EntitlementService(ResumeDbContext db) : IEntitlementService
{
    public async Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users
            .Include(u => u.Subscription)
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
            return new EntitlementStatus(false, 0, "none", null);

        var sub = user.Subscription;
        var active = IsActive(sub);
        var status = sub is null ? "none" : (sub.CanceledAt is not null ? "canceling" : sub.Status.ToString().ToLowerInvariant());

        return new EntitlementStatus(
            IsPaid: active,
            CreditsRemaining: user.AiCreditsBalance,
            SubscriptionStatus: status,
            CurrentPeriodEnd: sub?.CurrentPeriodEnd);
    }

    public async Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users
            .Include(u => u.Subscription)
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null) return false;
        return IsActive(user.Subscription) || user.AiCreditsBalance > 0;
    }

    public async Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users
            .Include(u => u.Subscription)
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null) return false;
        if (IsActive(user.Subscription)) return true; // unlimited under an active subscription

        // Atomic single-credit decrement; the WHERE guard makes concurrent spends race-safe.
        var rows = await db.Users
            .Where(u => u.Id == userId && u.AiCreditsBalance > 0)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance - 1), ct);

        return rows == 1;
    }

    public async Task ActivateSubscriptionAsync(
        Guid userId,
        string providerCustomerId,
        string? providerSubscriptionId,
        DateTime periodStart,
        DateTime periodEnd,
        CancellationToken ct = default)
    {
        var sub = await db.Subscriptions.FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (sub is null)
        {
            sub = new Subscription { UserId = userId };
            db.Subscriptions.Add(sub);
        }

        sub.Status = SubscriptionStatus.Active;
        sub.ProviderCustomerId = providerCustomerId;
        if (!string.IsNullOrEmpty(providerSubscriptionId))
            sub.ProviderSubscriptionId = providerSubscriptionId;
        sub.CurrentPeriodStart = periodStart;
        sub.CurrentPeriodEnd = periodEnd;
        sub.CanceledAt = null;

        await db.SaveChangesAsync(ct);
    }

    public async Task ExtendSubscriptionAsync(Guid userId, CancellationToken ct = default)
    {
        var sub = await db.Subscriptions.FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (sub is null) return;

        var now = DateTime.UtcNow;
        var from = sub.CurrentPeriodEnd > now ? sub.CurrentPeriodEnd : now;
        sub.CurrentPeriodStart = now;
        sub.CurrentPeriodEnd = from.AddMonths(1);
        sub.Status = SubscriptionStatus.Active;

        await db.SaveChangesAsync(ct);
    }

    public async Task CancelSubscriptionAsync(Guid userId, CancellationToken ct = default)
    {
        var sub = await db.Subscriptions.FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (sub is null) return;

        // Keep access until the period ends; just mark canceled and stop renewing.
        sub.CanceledAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default)
    {
        if (credits <= 0) return;
        await db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance + credits), ct);
    }

    private static bool IsActive(Subscription? sub) =>
        sub is not null && sub.Status == SubscriptionStatus.Active && sub.CurrentPeriodEnd > DateTime.UtcNow;
}

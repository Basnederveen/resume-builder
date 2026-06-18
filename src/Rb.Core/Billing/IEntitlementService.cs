namespace Rb.Core.Billing;

/// <summary>
/// Owns the read/write of a user's AI entitlement: subscription state + credit balance.
/// Gating uses <see cref="CanUseAiAsync"/> before work and <see cref="TrySpendAiUseAsync"/> after success.
/// </summary>
public interface IEntitlementService
{
    Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default);

    /// <summary>True if the user has an active subscription OR at least one AI credit.</summary>
    Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default);

    /// <summary>
    /// No-op (returns true) under an active subscription; otherwise atomically decrements one credit.
    /// Returns false if no entitlement remained (race-safe).
    /// </summary>
    Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default);

    Task ActivateSubscriptionAsync(
        Guid userId,
        string providerCustomerId,
        string? providerSubscriptionId,
        DateTime periodStart,
        DateTime periodEnd,
        CancellationToken ct = default);

    /// <summary>Roll a paid recurring renewal forward by one month from the later of now / current end.</summary>
    Task ExtendSubscriptionAsync(Guid userId, CancellationToken ct = default);

    Task CancelSubscriptionAsync(Guid userId, CancellationToken ct = default);

    Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default);
}

public sealed record EntitlementStatus(
    bool IsPaid,
    int CreditsRemaining,
    string SubscriptionStatus,
    DateTime? CurrentPeriodEnd);

namespace Rb.Core.Billing;

/// <summary>
/// Owns the read/write of a user's AI entitlement: a one-off AI credit balance.
/// Gating uses <see cref="CanUseAiAsync"/> before work and <see cref="TrySpendAiUseAsync"/> after success.
/// </summary>
public interface IEntitlementService
{
    Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default);

    /// <summary>True if the user has at least one AI credit.</summary>
    Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default);

    /// <summary>Atomically decrements one credit. Returns false if no credit remained (race-safe).</summary>
    Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default);

    Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default);
}

public sealed record EntitlementStatus(int CreditsRemaining);

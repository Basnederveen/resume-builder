using Rb.Core.Entities.Billing;

namespace Rb.Core.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // --- Billing ---
    /// <summary>One-off AI credits available to spend (hot-path gating counter).</summary>
    public int AiCreditsBalance { get; set; }

    /// <summary>Provider-agnostic customer id (e.g. Mollie customer) used for recurring billing.</summary>
    public string? PaymentCustomerId { get; set; }

    /// <summary>The user's subscription, if any (0..1).</summary>
    public Subscription? Subscription { get; set; }
}

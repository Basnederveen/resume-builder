namespace Rb.Core.Entities.Billing;

public enum SubscriptionStatus
{
    Active = 0,
    PastDue = 1,
    Canceled = 2,
    Expired = 3,
}

/// <summary>A user's recurring subscription (1:1 with <see cref="User"/>).</summary>
public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public SubscriptionStatus Status { get; set; } = SubscriptionStatus.Active;

    public DateTime CurrentPeriodStart { get; set; }
    public DateTime CurrentPeriodEnd { get; set; }

    /// <summary>Set when the user cancels; access continues until <see cref="CurrentPeriodEnd"/>.</summary>
    public DateTime? CanceledAt { get; set; }

    // Provider-specific ids (Mollie today; provider-agnostic naming for future Stripe support).
    public string? ProviderCustomerId { get; set; }
    public string? ProviderSubscriptionId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

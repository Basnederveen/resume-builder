namespace Rb.Core.Entities.Billing;

public enum PaymentEventStatus
{
    Pending = 0,
    Processing = 1,
    Completed = 2,
    Failed = 3,
}

/// <summary>
/// Tracks a single provider payment so webhook (and verify-poll) processing is idempotent.
/// <see cref="ProviderPaymentId"/> is uniquely indexed.
/// </summary>
public class PaymentEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }

    public string ProviderPaymentId { get; set; } = string.Empty;

    /// <summary>"subscription_upgrade" | "credit_purchase" | "subscription_renewal".</summary>
    public string EventType { get; set; } = string.Empty;

    public PaymentEventStatus Status { get; set; } = PaymentEventStatus.Pending;

    public decimal Amount { get; set; }
    public int? CreditsGranted { get; set; }
    public string? ErrorMessage { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }
}

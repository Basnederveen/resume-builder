namespace Rb.Core.Entities.Billing;

public enum CreditPurchaseStatus
{
    Pending = 0,
    Processing = 1,
    Completed = 2,
    Failed = 3,
    Cancelled = 4,
}

/// <summary>A one-off purchase of AI credits (audit trail; the live balance lives on <see cref="User.AiCreditsBalance"/>).</summary>
public class CreditPurchase
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }

    /// <summary>Id of the credit pack from BillingOptions (e.g. "pack-10").</summary>
    public string PackId { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal TotalAmount { get; set; }

    public string? ProviderPaymentId { get; set; }
    public CreditPurchaseStatus Status { get; set; } = CreditPurchaseStatus.Pending;
    public string? ErrorMessage { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
}

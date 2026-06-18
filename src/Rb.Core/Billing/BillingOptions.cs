namespace Rb.Core.Billing;

/// <summary>Plan/tier configuration (bound from the "Billing" config section).</summary>
public sealed class BillingOptions
{
    public const string SectionName = "Billing";

    public decimal SubscriptionPriceMonthly { get; set; } = 5.00m;
    public string SubscriptionDisplayName { get; set; } = "Pro";
    public List<CreditPack> CreditPacks { get; set; } = new();
}

public sealed class CreditPack
{
    public string Id { get; set; } = string.Empty;     // e.g. "pack-10"
    public int Credits { get; set; }
    public decimal Price { get; set; }
    public string DisplayName { get; set; } = string.Empty;
}

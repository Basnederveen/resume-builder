namespace Rb.Core.Billing;

/// <summary>Plan/tier configuration (bound from the "Billing" config section).</summary>
public sealed class BillingOptions
{
    public const string SectionName = "Billing";

    /// <summary>Free AI credits granted to a user on registration.</summary>
    public int WelcomeCredits { get; set; } = 3;

    public List<CreditPack> CreditPacks { get; set; } = new();
}

public sealed class CreditPack
{
    public string Id { get; set; } = string.Empty;     // e.g. "pack-10"
    public int Credits { get; set; }
    public decimal Price { get; set; }
    public string DisplayName { get; set; } = string.Empty;
}

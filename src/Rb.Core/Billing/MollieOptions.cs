namespace Rb.Core.Billing;

/// <summary>Mollie configuration (bound from the "Mollie" config section).</summary>
public sealed class MollieOptions
{
    public const string SectionName = "Mollie";

    public string? TestApiKey { get; set; }
    public string? LiveApiKey { get; set; }

    /// <summary>If a user's email matches this, the test key is used (dev/QA convenience).</summary>
    public string? TestModeAllowedEmail { get; set; }

    /// <summary>Public base URL Mollie calls back; the WebhookSecret is appended as a path segment.</summary>
    public string? WebhookUrl { get; set; }
    public string? WebhookSecret { get; set; }

    /// <summary>Extra hosts allowed as post-payment redirect targets (in addition to localhost + Frontend:BaseUrl).</summary>
    public string[]? AllowedReturnDomains { get; set; }
}

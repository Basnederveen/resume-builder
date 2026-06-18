using Microsoft.Extensions.Options;
using Rb.Core.Billing;

namespace Rb.Api.Billing;

/// <summary>Allows localhost, the configured frontend host, and any extra Mollie:AllowedReturnDomains; https-only off localhost.</summary>
public sealed class PaymentReturnUrlValidator(IConfiguration configuration, IOptions<MollieOptions> mollieOptions)
    : IPaymentReturnUrlValidator
{
    private readonly MollieOptions _mollie = mollieOptions.Value;

    public bool IsValid(string returnUrl)
    {
        if (string.IsNullOrWhiteSpace(returnUrl)) return false;
        if (!Uri.TryCreate(returnUrl, UriKind.Absolute, out var uri)) return false;

        var allowedHosts = new List<string> { "localhost", "127.0.0.1" };

        var frontendUrl = configuration["Frontend:BaseUrl"];
        if (!string.IsNullOrEmpty(frontendUrl) && Uri.TryCreate(frontendUrl, UriKind.Absolute, out var frontendUri))
            allowedHosts.Add(frontendUri.Host);

        if (_mollie.AllowedReturnDomains is { Length: > 0 } extra)
            allowedHosts.AddRange(extra);

        return allowedHosts.Contains(uri.Host, StringComparer.OrdinalIgnoreCase)
               && (uri.Scheme == "https" || uri.Host == "localhost" || uri.Host == "127.0.0.1");
    }
}

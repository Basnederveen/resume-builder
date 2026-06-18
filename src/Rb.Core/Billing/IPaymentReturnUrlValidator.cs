namespace Rb.Core.Billing;

/// <summary>Validates post-payment redirect URLs against an allow-list (anti open-redirect).</summary>
public interface IPaymentReturnUrlValidator
{
    bool IsValid(string returnUrl);
}

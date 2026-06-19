namespace Rb.Core.Billing;

/// <summary>
/// Provider-agnostic payment surface. Mollie implements it today; a Stripe implementation
/// could be swapped in via DI without touching callers. No provider SDK types leak through here.
/// </summary>
public interface IPaymentProvider
{
    /// <summary>Start hosted checkout for a one-off credit pack.</summary>
    Task<CheckoutSession> CreateCreditPackCheckoutAsync(Guid userId, string packId, string returnUrl, CancellationToken ct = default);

    Task<PaymentStatusResult> GetPaymentStatusAsync(string paymentId, CancellationToken ct = default);

    /// <summary>Idempotently process a provider payment by id (webhook entry point and verify-poll fallback).</summary>
    Task ProcessWebhookAsync(string providerPaymentId, CancellationToken ct = default);
}

public sealed record CheckoutSession(string PaymentId, string CheckoutUrl);

public sealed record PaymentStatusResult(string Status, bool IsPaid, bool IsFailed, bool IsCanceled, bool IsPending);

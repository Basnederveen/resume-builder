namespace Rb.Contracts.Billing;

public record PlanInfo(decimal SubscriptionPriceMonthly, string SubscriptionDisplayName, IReadOnlyList<CreditPackDto> CreditPacks);

public record CreditPackDto(string Id, int Credits, decimal Price, string DisplayName);

public record CheckoutRequest(string ReturnUrl);

public record CreditPurchaseRequest(string PackId, string ReturnUrl);

public record CheckoutResponse(string PaymentId, string CheckoutUrl);

public record PaymentStatusDto(string Status, bool IsPaid, bool IsFailed, bool IsCanceled, bool IsPending);

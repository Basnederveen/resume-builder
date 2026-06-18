using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Mollie.Api.Client;
using Mollie.Api.Models;
using Mollie.Api.Models.Customer;
using Mollie.Api.Models.Payment.Request;
using Mollie.Api.Models.Payment.Response;
using Mollie.Api.Models.Subscription;
using Rb.Core.Billing;
using Rb.Core.Entities;
using Rb.Core.Entities.Billing;
using Rb.Data;

namespace Rb.Api.Billing;

/// <summary>
/// Mollie implementation of <see cref="IPaymentProvider"/>. Mirrors the Quoter integration:
/// customer + "first"-sequence mandate for the subscription, one-off payments for credit packs,
/// and idempotent webhook processing guarded by <see cref="PaymentEvent"/>.
/// Subscription/credit state is owned by <see cref="IEntitlementService"/>; this class only calls
/// Mollie and records payment/purchase rows.
/// </summary>
public sealed class MolliePaymentProvider : IPaymentProvider
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly ResumeDbContext _db;
    private readonly IEntitlementService _entitlements;
    private readonly IPaymentReturnUrlValidator _returnUrlValidator;
    private readonly MollieOptions _mollie;
    private readonly BillingOptions _billing;
    private readonly ILogger<MolliePaymentProvider> _logger;
    private readonly string _webhookUrl;

    public MolliePaymentProvider(
        ResumeDbContext db,
        IEntitlementService entitlements,
        IPaymentReturnUrlValidator returnUrlValidator,
        IOptions<MollieOptions> mollieOptions,
        IOptions<BillingOptions> billingOptions,
        ILogger<MolliePaymentProvider> logger)
    {
        _db = db;
        _entitlements = entitlements;
        _returnUrlValidator = returnUrlValidator;
        _mollie = mollieOptions.Value;
        _billing = billingOptions.Value;
        _logger = logger;
        _webhookUrl = BuildWebhookUrl(_mollie);
    }

    public async Task<CheckoutSession> CreateSubscriptionCheckoutAsync(Guid userId, string returnUrl, CancellationToken ct = default)
    {
        ValidateReturnUrl(returnUrl);
        var user = await GetUserOrThrowAsync(userId, ct);
        var customerId = await GetOrCreateCustomerAsync(user, ct);

        var apiKey = await ResolveApiKeyAsync(userId, ct);
        using var paymentClient = new PaymentClient(apiKey);

        var request = new PaymentRequest
        {
            Amount = new Amount(Currency.EUR, _billing.SubscriptionPriceMonthly),
            Description = $"{_billing.SubscriptionDisplayName} subscription",
            RedirectUrl = returnUrl,
            WebhookUrl = _webhookUrl,
            SequenceType = "first",
            CustomerId = customerId,
            Metadata = JsonSerializer.Serialize(new MollieMetadata
            {
                UserId = userId.ToString(),
                Type = "subscription_upgrade",
                CreateRecurring = true,
            }, Json),
        };

        var payment = await paymentClient.CreatePaymentAsync(request);

        _db.PaymentEvents.Add(new PaymentEvent
        {
            UserId = userId,
            ProviderPaymentId = payment.Id,
            EventType = "subscription_upgrade",
            Status = PaymentEventStatus.Pending,
            Amount = _billing.SubscriptionPriceMonthly,
        });
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Created Mollie subscription payment {PaymentId} for user {UserId}", payment.Id, userId);
        return new CheckoutSession(payment.Id, payment.Links.Checkout?.Href ?? string.Empty);
    }

    public async Task<CheckoutSession> CreateCreditPackCheckoutAsync(Guid userId, string packId, string returnUrl, CancellationToken ct = default)
    {
        ValidateReturnUrl(returnUrl);
        var pack = _billing.CreditPacks.FirstOrDefault(p => p.Id == packId)
            ?? throw new InvalidOperationException($"Unknown credit pack '{packId}'.");
        var user = await GetUserOrThrowAsync(userId, ct);
        var customerId = await GetOrCreateCustomerAsync(user, ct);

        var purchase = new CreditPurchase
        {
            UserId = userId,
            PackId = pack.Id,
            Quantity = pack.Credits,
            TotalAmount = pack.Price,
            Status = CreditPurchaseStatus.Pending,
        };
        _db.CreditPurchases.Add(purchase);
        await _db.SaveChangesAsync(ct);

        var apiKey = await ResolveApiKeyAsync(userId, ct);
        using var paymentClient = new PaymentClient(apiKey);

        var request = new PaymentRequest
        {
            Amount = new Amount(Currency.EUR, pack.Price),
            Description = pack.DisplayName,
            RedirectUrl = returnUrl,
            WebhookUrl = _webhookUrl,
            CustomerId = customerId,
            Metadata = JsonSerializer.Serialize(new MollieMetadata
            {
                UserId = userId.ToString(),
                Type = "credit_purchase",
                PackId = pack.Id,
                Credits = pack.Credits,
            }, Json),
        };

        var payment = await paymentClient.CreatePaymentAsync(request);

        purchase.ProviderPaymentId = payment.Id;
        _db.PaymentEvents.Add(new PaymentEvent
        {
            UserId = userId,
            ProviderPaymentId = payment.Id,
            EventType = "credit_purchase",
            Status = PaymentEventStatus.Pending,
            Amount = pack.Price,
            CreditsGranted = pack.Credits,
        });
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Created Mollie credit-pack payment {PaymentId} ({PackId}) for user {UserId}", payment.Id, pack.Id, userId);
        return new CheckoutSession(payment.Id, payment.Links.Checkout?.Href ?? string.Empty);
    }

    public async Task<string> CreateRecurringSubscriptionAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await GetUserOrThrowAsync(userId, ct);
        if (string.IsNullOrEmpty(user.PaymentCustomerId))
            throw new InvalidOperationException("No payment customer id; cannot create recurring subscription.");

        var apiKey = await ResolveApiKeyAsync(userId, ct);
        using var subscriptionClient = new SubscriptionClient(apiKey);

        var request = new SubscriptionRequest
        {
            Amount = new Amount(Currency.EUR, _billing.SubscriptionPriceMonthly),
            Interval = "1 month",
            Description = $"{_billing.SubscriptionDisplayName} subscription",
            StartDate = DateTime.UtcNow.AddMonths(1), // first recurring charge one month out (the "first" payment covered now)
            WebhookUrl = _webhookUrl,
            Metadata = JsonSerializer.Serialize(new MollieMetadata
            {
                UserId = userId.ToString(),
                Type = "subscription_renewal",
            }, Json),
        };

        var response = await subscriptionClient.CreateSubscriptionAsync(user.PaymentCustomerId, request);
        _logger.LogInformation("Created Mollie recurring subscription {SubscriptionId} for user {UserId}", response.Id, userId);
        return response.Id;
    }

    public async Task CancelSubscriptionAsync(Guid userId, CancellationToken ct = default)
    {
        var sub = await _db.Subscriptions.FirstOrDefaultAsync(s => s.UserId == userId, ct);
        if (sub is { ProviderSubscriptionId: not null and not "", ProviderCustomerId: not null and not "" })
        {
            try
            {
                var apiKey = await ResolveApiKeyAsync(userId, ct);
                using var subscriptionClient = new SubscriptionClient(apiKey);
                await subscriptionClient.CancelSubscriptionAsync(sub.ProviderCustomerId!, sub.ProviderSubscriptionId!);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to cancel Mollie subscription {SubscriptionId}; cancelling locally anyway", sub.ProviderSubscriptionId);
            }
        }

        await _entitlements.CancelSubscriptionAsync(userId, ct);
    }

    public async Task<PaymentStatusResult> GetPaymentStatusAsync(string paymentId, CancellationToken ct = default)
    {
        var userId = await _db.PaymentEvents
            .Where(e => e.ProviderPaymentId == paymentId)
            .Select(e => e.UserId)
            .FirstOrDefaultAsync(ct);

        var apiKey = await ResolveApiKeyAsync(userId, ct);
        using var paymentClient = new PaymentClient(apiKey);
        var payment = await paymentClient.GetPaymentAsync(paymentId);
        return ToStatus(payment.Status);
    }

    public async Task ProcessWebhookAsync(string providerPaymentId, CancellationToken ct = default)
    {
        var evt = await _db.PaymentEvents.FirstOrDefaultAsync(e => e.ProviderPaymentId == providerPaymentId, ct);
        if (evt is { Status: PaymentEventStatus.Completed or PaymentEventStatus.Failed })
        {
            _logger.LogInformation("Payment {PaymentId} already {Status}; skipping duplicate webhook", providerPaymentId, evt.Status);
            return;
        }

        var apiKey = await ResolveApiKeyAsync(evt?.UserId, ct);
        PaymentResponse payment;
        using (var paymentClient = new PaymentClient(apiKey))
            payment = await paymentClient.GetPaymentAsync(providerPaymentId);

        if (payment.Status != "paid")
        {
            _logger.LogInformation("Payment {PaymentId} not paid (status {Status}); ignoring", providerPaymentId, payment.Status);
            return;
        }

        var meta = ParseMetadata(payment.Metadata);
        if (meta is null || !Guid.TryParse(meta.UserId, out var userId))
        {
            _logger.LogWarning("Payment {PaymentId} has no usable metadata; ignoring", providerPaymentId);
            return;
        }

        // Untracked + recurring renewal: roll the period forward (idempotent via the unique PaymentEvent row).
        if (evt is null)
        {
            if (meta.Type == "subscription_renewal")
            {
                _db.PaymentEvents.Add(new PaymentEvent
                {
                    UserId = userId,
                    ProviderPaymentId = providerPaymentId,
                    EventType = "subscription_renewal",
                    Status = PaymentEventStatus.Completed,
                    Amount = _billing.SubscriptionPriceMonthly,
                    ProcessedAt = DateTime.UtcNow,
                });
                await _entitlements.ExtendSubscriptionAsync(userId, ct);
                await _db.SaveChangesAsync(ct);
                _logger.LogInformation("Processed recurring renewal {PaymentId} for user {UserId}", providerPaymentId, userId);
            }
            return;
        }

        evt.Status = PaymentEventStatus.Processing;
        await _db.SaveChangesAsync(ct);

        try
        {
            switch (meta.Type)
            {
                case "subscription_upgrade":
                {
                    var user = await GetUserOrThrowAsync(userId, ct);
                    string? subscriptionId = meta.CreateRecurring ? await CreateRecurringSubscriptionAsync(userId, ct) : null;
                    var start = DateTime.UtcNow;
                    await _entitlements.ActivateSubscriptionAsync(
                        userId, user.PaymentCustomerId ?? string.Empty, subscriptionId, start, start.AddMonths(1), ct);
                    break;
                }
                case "credit_purchase":
                {
                    var purchase = await _db.CreditPurchases
                        .FirstOrDefaultAsync(p => p.ProviderPaymentId == providerPaymentId, ct);
                    if (purchase is not null && purchase.Status != CreditPurchaseStatus.Completed)
                    {
                        purchase.Status = CreditPurchaseStatus.Completed;
                        purchase.CompletedAt = DateTime.UtcNow;
                    }
                    await _entitlements.AddCreditsAsync(userId, meta.Credits, ct);
                    break;
                }
                default:
                    _logger.LogWarning("Payment {PaymentId} has unknown metadata type {Type}", providerPaymentId, meta.Type);
                    break;
            }

            evt.Status = PaymentEventStatus.Completed;
            evt.ProcessedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            _logger.LogInformation("Processed payment {PaymentId} ({Type}) for user {UserId}", providerPaymentId, meta.Type, userId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing payment {PaymentId}", providerPaymentId);
            evt.Status = PaymentEventStatus.Failed;
            evt.ErrorMessage = ex.Message;
            await _db.SaveChangesAsync(ct);
            throw; // let the webhook return 500 so Mollie retries
        }
    }

    // --- helpers ---

    private async Task<string> GetOrCreateCustomerAsync(User user, CancellationToken ct)
    {
        if (!string.IsNullOrEmpty(user.PaymentCustomerId))
            return user.PaymentCustomerId;

        var apiKey = await ResolveApiKeyAsync(user.Id, ct);
        using var customerClient = new CustomerClient(apiKey);
        var customer = await customerClient.CreateCustomerAsync(new CustomerRequest
        {
            Email = user.Email,
            Name = user.Email,
            Metadata = JsonSerializer.Serialize(new { userId = user.Id.ToString() }, Json),
        });

        user.PaymentCustomerId = customer.Id;
        await _db.SaveChangesAsync(ct);
        _logger.LogInformation("Created Mollie customer {CustomerId} for user {UserId}", customer.Id, user.Id);
        return customer.Id;
    }

    private async Task<string> ResolveApiKeyAsync(Guid? userId, CancellationToken ct)
    {
        if (userId.HasValue && !string.IsNullOrEmpty(_mollie.TestModeAllowedEmail))
        {
            var email = await _db.Users.Where(u => u.Id == userId.Value).Select(u => u.Email).FirstOrDefaultAsync(ct);
            if (string.Equals(email, _mollie.TestModeAllowedEmail, StringComparison.OrdinalIgnoreCase))
                return _mollie.TestApiKey is { Length: > 0 } test
                    ? test
                    : throw new InvalidOperationException("Mollie test API key not configured.");
        }

        return _mollie.LiveApiKey is { Length: > 0 } live
            ? live
            : throw new InvalidOperationException("Mollie live API key not configured.");
    }

    private async Task<User> GetUserOrThrowAsync(Guid userId, CancellationToken ct) =>
        await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new InvalidOperationException($"User {userId} not found.");

    private void ValidateReturnUrl(string returnUrl)
    {
        if (!_returnUrlValidator.IsValid(returnUrl))
            throw new InvalidOperationException("Invalid return URL.");
    }

    private static PaymentStatusResult ToStatus(string status) => new(
        Status: status,
        IsPaid: status == "paid",
        IsFailed: status == "failed",
        IsCanceled: status == "canceled",
        IsPending: status is "pending" or "open");

    private static MollieMetadata? ParseMetadata(string? metadata)
    {
        if (string.IsNullOrWhiteSpace(metadata)) return null;
        try { return JsonSerializer.Deserialize<MollieMetadata>(metadata, Json); }
        catch (JsonException) { return null; }
    }

    private static string BuildWebhookUrl(MollieOptions mollie)
    {
        var baseUrl = mollie.WebhookUrl ?? throw new InvalidOperationException("Mollie webhook URL not configured.");
        var secret = mollie.WebhookSecret;
        if (string.IsNullOrWhiteSpace(secret)) return baseUrl;

        var normalized = baseUrl.TrimEnd('/');
        return normalized.EndsWith($"/{secret}", StringComparison.Ordinal)
            ? normalized
            : $"{normalized}/{Uri.EscapeDataString(secret)}";
    }

    private sealed class MollieMetadata
    {
        public string UserId { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string? PackId { get; set; }
        public int Credits { get; set; }
        public bool CreateRecurring { get; set; }
    }
}

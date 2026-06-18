using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Rb.Contracts.Auth;
using Rb.Contracts.Billing;
using Rb.Core.Auth;
using Rb.Core.Billing;
using Rb.Data;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/billing")]
public sealed class BillingController(
    IPaymentProvider provider,
    IEntitlementService entitlements,
    IOptions<BillingOptions> billingOptions,
    ResumeDbContext db,
    ICurrentUser me,
    ILogger<BillingController> logger) : ControllerBase
{
    private readonly BillingOptions _billing = billingOptions.Value;

    [HttpGet("plan")]
    public ActionResult<PlanInfo> Plan() => Ok(new PlanInfo(
        _billing.SubscriptionPriceMonthly,
        _billing.SubscriptionDisplayName,
        _billing.CreditPacks
            .Select(p => new CreditPackDto(p.Id, p.Credits, p.Price, p.DisplayName))
            .ToList()));

    [HttpGet("status")]
    public async Task<ActionResult<BillingInfo>> Status() => Ok(await BillingInfoAsync());

    [HttpPost("subscribe")]
    public async Task<ActionResult<CheckoutResponse>> Subscribe(CheckoutRequest req)
    {
        try
        {
            var session = await provider.CreateSubscriptionCheckoutAsync(me.UserId, req.ReturnUrl, HttpContext.RequestAborted);
            return Ok(new CheckoutResponse(session.PaymentId, session.CheckoutUrl));
        }
        catch (InvalidOperationException ex)
        {
            logger.LogWarning(ex, "Subscribe failed for user {UserId}", me.UserId);
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost("credits/purchase")]
    public async Task<ActionResult<CheckoutResponse>> PurchaseCredits(CreditPurchaseRequest req)
    {
        try
        {
            var session = await provider.CreateCreditPackCheckoutAsync(me.UserId, req.PackId, req.ReturnUrl, HttpContext.RequestAborted);
            return Ok(new CheckoutResponse(session.PaymentId, session.CheckoutUrl));
        }
        catch (InvalidOperationException ex)
        {
            logger.LogWarning(ex, "Credit purchase failed for user {UserId}", me.UserId);
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("payment/{paymentId}")]
    public async Task<ActionResult<PaymentStatusDto>> Payment(string paymentId)
    {
        if (!await OwnsPaymentAsync(paymentId)) return NotFound();
        var s = await provider.GetPaymentStatusAsync(paymentId, HttpContext.RequestAborted);
        return Ok(new PaymentStatusDto(s.Status, s.IsPaid, s.IsFailed, s.IsCanceled, s.IsPending));
    }

    /// <summary>
    /// Poll-and-apply fallback for after the Mollie redirect — needed in local dev where Mollie
    /// can't reach localhost to deliver the webhook. Idempotent (PaymentEvent guards re-processing).
    /// </summary>
    [HttpPost("payment/{paymentId}/verify")]
    public async Task<ActionResult<BillingInfo>> Verify(string paymentId)
    {
        if (!await OwnsPaymentAsync(paymentId)) return NotFound();

        const int maxAttempts = 5;
        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            var s = await provider.GetPaymentStatusAsync(paymentId, HttpContext.RequestAborted);
            if (s.IsPaid)
            {
                await provider.ProcessWebhookAsync(paymentId, HttpContext.RequestAborted);
                break;
            }
            if (s.IsFailed || s.IsCanceled)
                return BadRequest(new { error = $"Payment {s.Status}." });
            if (attempt < maxAttempts)
                await Task.Delay(1000, HttpContext.RequestAborted);
        }

        return Ok(await BillingInfoAsync());
    }

    [HttpPost("subscription/cancel")]
    public async Task<IActionResult> CancelSubscription()
    {
        await provider.CancelSubscriptionAsync(me.UserId, HttpContext.RequestAborted);
        return NoContent();
    }

    private async Task<bool> OwnsPaymentAsync(string paymentId) =>
        await db.PaymentEvents.AnyAsync(e => e.ProviderPaymentId == paymentId && e.UserId == me.UserId);

    private async Task<BillingInfo> BillingInfoAsync()
    {
        var s = await entitlements.GetStatusAsync(me.UserId);
        return new BillingInfo(s.IsPaid, s.CreditsRemaining, s.SubscriptionStatus, s.CurrentPeriodEnd);
    }
}

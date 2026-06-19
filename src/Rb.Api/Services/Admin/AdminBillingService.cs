using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Admin;
using Rb.Core.Entities.Billing;
using Rb.Data;

namespace Rb.Api.Services.Admin;

public sealed class AdminBillingService(ResumeDbContext db) : IAdminBillingService
{
    public async Task<AdminBillingOverview> GetOverviewAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var subsByStatus = await db.Subscriptions
            .GroupBy(s => s.Status)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, ct);

        var completedPayments = db.PaymentEvents.Where(p => p.Status == PaymentEventStatus.Completed);
        var revenueThisMonth = await completedPayments
            .Where(p => p.ProcessedAt != null && p.ProcessedAt >= startOfMonth)
            .SumAsync(p => (decimal?)p.Amount, ct) ?? 0m;
        var revenueTotal = await completedPayments.SumAsync(p => (decimal?)p.Amount, ct) ?? 0m;

        var completedPurchasesThisMonth = db.CreditPurchases
            .Where(c => c.Status == CreditPurchaseStatus.Completed && c.CompletedAt != null && c.CompletedAt >= startOfMonth);
        var creditPurchasesThisMonth = await completedPurchasesThisMonth.CountAsync(ct);
        var creditsSoldThisMonth = await completedPurchasesThisMonth.SumAsync(c => (int?)c.Quantity, ct) ?? 0;

        // AiUsage is soft-delete filtered → ignore filters for global aggregates.
        var aiThisMonth = db.AiUsage.IgnoreQueryFilters().Where(a => a.CreatedAt >= startOfMonth);
        var aiCallsThisMonth = await aiThisMonth.CountAsync(ct);
        var inputTokens = await aiThisMonth.SumAsync(a => (long)a.InputTokens, ct);
        var outputTokens = await aiThisMonth.SumAsync(a => (long)a.OutputTokens, ct);

        var allAi = db.AiUsage.IgnoreQueryFilters();
        // Aggregate in the DB, then order in memory (EF can't translate OrderBy over the projected DTO).
        var byFeature = (await allAi
            .GroupBy(a => a.Feature)
            .Select(g => new AdminAiUsageByKeyDto(g.Key, g.Count(), g.Sum(a => (long)a.InputTokens), g.Sum(a => (long)a.OutputTokens)))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Calls)
            .ToList();
        var byModel = (await allAi
            .GroupBy(a => a.Model)
            .Select(g => new AdminAiUsageByKeyDto(g.Key, g.Count(), g.Sum(a => (long)a.InputTokens), g.Sum(a => (long)a.OutputTokens)))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Calls)
            .ToList();

        var recentPayments = await db.PaymentEvents
            .OrderByDescending(p => p.CreatedAt)
            .Take(10)
            .Select(p => new AdminRecentPaymentDto(p.EventType, p.Amount, p.Status.ToString(), p.CreatedAt, p.ProcessedAt))
            .ToListAsync(ct);

        return new AdminBillingOverview(
            subsByStatus.GetValueOrDefault(SubscriptionStatus.Active),
            subsByStatus.GetValueOrDefault(SubscriptionStatus.PastDue),
            subsByStatus.GetValueOrDefault(SubscriptionStatus.Canceled),
            revenueThisMonth,
            revenueTotal,
            creditPurchasesThisMonth,
            creditsSoldThisMonth,
            aiCallsThisMonth,
            inputTokens,
            outputTokens,
            byFeature,
            byModel,
            recentPayments);
    }
}

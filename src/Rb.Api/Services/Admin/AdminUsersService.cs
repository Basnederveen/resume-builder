using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Admin;
using Rb.Data;

namespace Rb.Api.Services.Admin;

public sealed class AdminUsersService(ResumeDbContext db, ILogger<AdminUsersService> logger) : IAdminUsersService
{
    public async Task<PagedResult<AdminUserListItemDto>> ListAsync(string? search, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var query = db.Users.AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.Email.ToLower().Contains(term));
        }

        var total = await query.CountAsync(ct);

        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.CreatedAt,
                u.AiCreditsBalance,
                SubStatus = u.Subscription != null ? u.Subscription.Status.ToString() : null,
                PeriodEnd = u.Subscription != null ? (DateTime?)u.Subscription.CurrentPeriodEnd : null,
            })
            .ToListAsync(ct);

        // AI calls this month per listed user, in one grouped query (AiUsage is soft-delete filtered → ignore).
        var startOfMonth = StartOfMonth();
        var ids = users.Select(u => u.Id).ToList();
        var callsByUser = await db.AiUsage.IgnoreQueryFilters()
            .Where(a => ids.Contains(a.UserId) && a.CreatedAt >= startOfMonth)
            .GroupBy(a => a.UserId)
            .Select(g => new { UserId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);

        var items = users
            .Select(u => new AdminUserListItemDto(
                u.Id, u.Email, u.CreatedAt, u.AiCreditsBalance, u.SubStatus, u.PeriodEnd,
                callsByUser.GetValueOrDefault(u.Id)))
            .ToList();

        return new PagedResult<AdminUserListItemDto>(items, total, page, pageSize);
    }

    public async Task<AdminUserDetailDto?> GetAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users
            .Include(u => u.Subscription)
            .FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null) return null;

        // Live content counts (default filter excludes soft-deleted, which is what we want here).
        var profileCount = await db.Profiles.CountAsync(p => p.UserId == userId, ct);
        var variantCount = await db.ResumeVariants.CountAsync(v => v.UserId == userId, ct);
        var templateCount = await db.Templates.CountAsync(t => t.UserId == userId, ct);

        var ai = db.AiUsage.IgnoreQueryFilters().Where(a => a.UserId == userId);
        var aiCallsTotal = await ai.LongCountAsync(ct);
        var inputTotal = await ai.SumAsync(a => (long)a.InputTokens, ct);
        var outputTotal = await ai.SumAsync(a => (long)a.OutputTokens, ct);
        var recentAi = await ai
            .OrderByDescending(a => a.CreatedAt)
            .Take(10)
            .Select(a => new AdminAiUsageRowDto(a.Feature, a.Model, a.InputTokens, a.OutputTokens, a.CreatedAt))
            .ToListAsync(ct);

        var recentPurchases = await db.CreditPurchases
            .Where(c => c.UserId == userId)
            .OrderByDescending(c => c.CreatedAt)
            .Take(10)
            .Select(c => new AdminCreditPurchaseDto(c.PackId, c.Quantity, c.TotalAmount, c.Status.ToString(), c.CreatedAt))
            .ToListAsync(ct);

        var sub = user.Subscription;
        return new AdminUserDetailDto(
            user.Id,
            user.Email,
            user.CreatedAt,
            user.AiCreditsBalance,
            user.PaymentCustomerId,
            sub?.Status.ToString(),
            sub?.CurrentPeriodStart,
            sub?.CurrentPeriodEnd,
            sub?.CanceledAt,
            profileCount,
            variantCount,
            templateCount,
            aiCallsTotal,
            inputTotal,
            outputTotal,
            recentAi,
            recentPurchases);
    }

    public async Task<int?> AdjustCreditsAsync(Guid userId, int delta, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null) return null;

        var newBalance = Math.Max(0, user.AiCreditsBalance + delta);
        logger.LogInformation("Admin credit adjustment for user {UserId}: {Old} -> {New} (delta {Delta})",
            userId, user.AiCreditsBalance, newBalance, delta);
        user.AiCreditsBalance = newBalance;
        await db.SaveChangesAsync(ct);
        return newBalance;
    }

    private static DateTime StartOfMonth()
    {
        var now = DateTime.UtcNow;
        return new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
    }
}

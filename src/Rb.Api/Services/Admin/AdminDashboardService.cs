using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Admin;
using Rb.Data;

namespace Rb.Api.Services.Admin;

public sealed class AdminDashboardService(ResumeDbContext db, IHostEnvironment env) : IAdminDashboardService
{
    // Process start, used for the uptime readout. Real runtime only (workflows never run this).
    private static readonly DateTime StartedAt = DateTime.UtcNow;

    public async Task<AdminDashboardStats> GetStatsAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var startOfDay = now.Date;
        var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var totalUsers = await db.Users.CountAsync(ct);
        var newUsersThisMonth = await db.Users.CountAsync(u => u.CreatedAt >= startOfMonth, ct);
        var totalTemplates = await db.Templates.CountAsync(ct);
        var systemTemplates = await db.Templates.CountAsync(t => t.IsSystem, ct);
        var totalVariants = await db.ResumeVariants.CountAsync(ct);

        // AiUsage is an OwnedEntity (soft-delete filtered) — ignore filters so admin totals are global.
        var ai = db.AiUsage.IgnoreQueryFilters();
        var aiCallsToday = await ai.CountAsync(a => a.CreatedAt >= startOfDay, ct);
        var aiThisMonth = ai.Where(a => a.CreatedAt >= startOfMonth);
        var aiCallsThisMonth = await aiThisMonth.CountAsync(ct);
        var inputTokens = await aiThisMonth.SumAsync(a => (long)a.InputTokens, ct);
        var outputTokens = await aiThisMonth.SumAsync(a => (long)a.OutputTokens, ct);

        var recentUsers = await db.Users
            .OrderByDescending(u => u.CreatedAt)
            .Take(5)
            .Select(u => new AdminRecentUserDto(
                u.Id,
                u.Email,
                u.CreatedAt))
            .ToListAsync(ct);

        return new AdminDashboardStats(
            totalUsers,
            newUsersThisMonth,
            totalTemplates,
            systemTemplates,
            totalVariants,
            aiCallsToday,
            aiCallsThisMonth,
            inputTokens,
            outputTokens,
            env.EnvironmentName,
            FormatUptime(now - StartedAt),
            recentUsers);
    }

    private static string FormatUptime(TimeSpan span)
    {
        if (span.TotalDays >= 1) return $"{(int)span.TotalDays}d {span.Hours}h {span.Minutes}m";
        if (span.TotalHours >= 1) return $"{span.Hours}h {span.Minutes}m";
        return $"{span.Minutes}m {span.Seconds}s";
    }
}

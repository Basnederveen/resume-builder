namespace Rb.Contracts.Admin;

// ----- Auth -----
public record AdminLoginRequest(string Username, string Password);
public record AdminLoginResponse(string Token, DateTime ExpiresAt);

// ----- Shared -----
public record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

// ----- Dashboard -----
public record AdminDashboardStats(
    int TotalUsers,
    int NewUsersThisMonth,
    int ActiveSubscriptions,
    int TotalTemplates,
    int SystemTemplates,
    int TotalVariants,
    int AiCallsToday,
    int AiCallsThisMonth,
    long InputTokensThisMonth,
    long OutputTokensThisMonth,
    decimal RevenueThisMonth,
    decimal RevenueTotal,
    string Environment,
    string Uptime,
    IReadOnlyList<AdminRecentUserDto> RecentUsers);

public record AdminRecentUserDto(Guid Id, string Email, DateTime CreatedAt, bool IsPaid, int AiCreditsBalance);

// ----- Users -----
public record AdminUserListItemDto(
    Guid Id,
    string Email,
    DateTime CreatedAt,
    int AiCreditsBalance,
    string? SubscriptionStatus,
    DateTime? CurrentPeriodEnd,
    int AiCallsThisMonth);

public record AdminUserDetailDto(
    Guid Id,
    string Email,
    DateTime CreatedAt,
    int AiCreditsBalance,
    string? PaymentCustomerId,
    string? SubscriptionStatus,
    DateTime? CurrentPeriodStart,
    DateTime? CurrentPeriodEnd,
    DateTime? CanceledAt,
    int ProfileCount,
    int VariantCount,
    int TemplateCount,
    long AiCallsTotal,
    long InputTokensTotal,
    long OutputTokensTotal,
    IReadOnlyList<AdminAiUsageRowDto> RecentAiUsage,
    IReadOnlyList<AdminCreditPurchaseDto> RecentPurchases);

public record AdminAiUsageRowDto(string Feature, string Model, int InputTokens, int OutputTokens, DateTime CreatedAt);
public record AdminCreditPurchaseDto(string PackId, int Quantity, decimal TotalAmount, string Status, DateTime CreatedAt);

public record AdminAdjustCreditsRequest(int Delta, string? Reason);

// ----- Templates -----
public record AdminTemplateDto(Guid Id, string Name, bool IsSystem, Guid? UserId, DateTime CreatedAt, bool IsBuiltIn);
public record AdminTemplateDetailDto(Guid Id, string Name, string Html, string Css, bool IsSystem, Guid? UserId, DateTime CreatedAt, bool IsBuiltIn);
public record AdminTemplateInput(string Name, string Html, string Css);
public record AdminTemplateValidationResult(bool Ok, string? Error);
public record AdminTemplatePreviewResult(bool Ok, string? Error, string? Html);

// ----- Billing & AI overview -----
public record AdminBillingOverview(
    int ActiveSubscriptions,
    int PastDueSubscriptions,
    int CanceledSubscriptions,
    decimal RevenueThisMonth,
    decimal RevenueTotal,
    int CreditPurchasesThisMonth,
    int CreditsSoldThisMonth,
    int AiCallsThisMonth,
    long InputTokensThisMonth,
    long OutputTokensThisMonth,
    IReadOnlyList<AdminAiUsageByKeyDto> UsageByFeature,
    IReadOnlyList<AdminAiUsageByKeyDto> UsageByModel,
    IReadOnlyList<AdminRecentPaymentDto> RecentPayments);

public record AdminAiUsageByKeyDto(string Key, int Calls, long InputTokens, long OutputTokens);
public record AdminRecentPaymentDto(string EventType, decimal Amount, string Status, DateTime CreatedAt, DateTime? ProcessedAt);

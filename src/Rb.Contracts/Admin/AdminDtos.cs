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
    int TotalTemplates,
    int SystemTemplates,
    int TotalVariants,
    int AiCallsToday,
    int AiCallsThisMonth,
    long InputTokensThisMonth,
    long OutputTokensThisMonth,
    string Environment,
    string Uptime,
    IReadOnlyList<AdminRecentUserDto> RecentUsers);

public record AdminRecentUserDto(Guid Id, string Email, DateTime CreatedAt);

// ----- Users -----
public record AdminUserListItemDto(
    Guid Id,
    string Email,
    DateTime CreatedAt,
    int AiCallsThisMonth);

public record AdminUserDetailDto(
    Guid Id,
    string Email,
    DateTime CreatedAt,
    bool HasAiKey,
    int ProfileCount,
    int VariantCount,
    int TemplateCount,
    long AiCallsTotal,
    long InputTokensTotal,
    long OutputTokensTotal,
    IReadOnlyList<AdminAiUsageRowDto> RecentAiUsage);

public record AdminAiUsageRowDto(string Feature, string Model, int InputTokens, int OutputTokens, DateTime CreatedAt);

// ----- Templates -----
public record AdminTemplateDto(Guid Id, string Name, bool IsSystem, Guid? UserId, DateTime CreatedAt, bool IsBuiltIn);
public record AdminTemplateDetailDto(Guid Id, string Name, string Html, string Css, bool IsSystem, Guid? UserId, DateTime CreatedAt, bool IsBuiltIn);
public record AdminTemplateInput(string Name, string Html, string Css);
public record AdminTemplateValidationResult(bool Ok, string? Error);
public record AdminTemplatePreviewResult(bool Ok, string? Error, string? Html);

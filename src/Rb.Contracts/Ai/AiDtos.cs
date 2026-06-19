namespace Rb.Contracts.Ai;

// ----- Feature 1: tailor a single line -----
public record TailorLineRequest(string Text, string? Instruction);
public record TailorLineResponse(string Original, string Suggestion);

// ----- Feature 2: tailor a whole variant's bullets -----
public record TailoredItem(Guid VariantItemId, string ItemType, string Original, string Suggestion);
public record TailorVariantResponse(IReadOnlyList<TailoredItem> Items);

// ----- Feature 3: assistant chat (stateless — client resends history) -----
public record AiChatTurn(string Role, string Content);   // Role: "user" | "assistant"
public record AiChatRequest(IReadOnlyList<AiChatTurn> Messages);
public record AiChatResponse(string Reply);

// ----- Feature 4: create a new variant from a pasted job description -----
public record CreateFromJobRequest(string JobDescription, string? Name, string? TargetRole, string? TargetCompany);
public record CreateFromJobResponse(Guid VariantId);

// ----- Per-user usage -----
public record AiUsageSummary(int CallCount, int TotalInputTokens, int TotalOutputTokens);

/// <summary>AI usage aggregated by a key (feature or model).</summary>
public record AiUsageByKey(string Key, int Calls, long InputTokens, long OutputTokens);

/// <summary>A single recent AI call, for the usage activity list.</summary>
public record AiUsageRecentCall(DateTime Date, string Feature, string Model, int InputTokens, int OutputTokens);

/// <summary>Detailed per-user AI usage: overall totals, breakdowns, and the most recent calls.</summary>
public record AiUsageDetail(
    AiUsageSummary Summary,
    IReadOnlyList<AiUsageByKey> ByFeature,
    IReadOnlyList<AiUsageByKey> ByModel,
    IReadOnlyList<AiUsageRecentCall> Recent);

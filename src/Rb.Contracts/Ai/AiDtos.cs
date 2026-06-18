namespace Rb.Contracts.Ai;

public record CraftSectionRequest(string Kind, string CurrentText, string? JobDescription, string? Tone);

public record CraftSectionResponse(string DraftText, string Model, bool Stubbed);

public record GenerateFromJdRequest(Guid ProfileId, string JobDescription, string? TargetRole);

public record GenerateFromJdResponse(string ResumeMarkdown, IReadOnlyList<string> SelectedHighlights, string Model, bool Stubbed);

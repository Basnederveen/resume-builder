namespace Rb.Contracts.Library;

public record ProfileDto(Guid Id, string Label, string FullName, string? Headline, string? Email,
    string? Phone, string? Location, string? Website, string? LinkedInUrl, string? PhotoUrl,
    DateOnly? DateOfBirth, int SortOrder);

public record ProfileInput(string Label, string FullName, string? Headline, string? Email,
    string? Phone, string? Location, string? Website, string? LinkedInUrl, string? PhotoUrl,
    DateOnly? DateOfBirth);

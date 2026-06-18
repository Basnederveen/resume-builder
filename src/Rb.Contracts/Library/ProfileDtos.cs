namespace Rb.Contracts.Library;

public record ProfileDto(string FullName, string? Headline, string? Email, string? Phone,
    string? Location, string? Website, string? LinkedInUrl, string? PhotoUrl, DateOnly? DateOfBirth);

public record ProfileInput(string FullName, string? Headline, string? Email, string? Phone,
    string? Location, string? Website, string? LinkedInUrl, string? PhotoUrl, DateOnly? DateOfBirth);

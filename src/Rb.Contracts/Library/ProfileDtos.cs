namespace Rb.Contracts.Library;

public record SocialLinkDto(string Platform, string Url);

public record ProfileDto(Guid Id, string Label, string FullName, string? Headline, string? Email,
    string? Phone, string? Location, string? Website, IReadOnlyList<SocialLinkDto> SocialLinks,
    string? PhotoUrl, DateOnly? DateOfBirth, int SortOrder);

public record ProfileInput(string Label, string FullName, string? Headline, string? Email,
    string? Phone, string? Location, string? Website, IReadOnlyList<SocialLinkDto>? SocialLinks,
    string? PhotoUrl, DateOnly? DateOfBirth);

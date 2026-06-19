namespace Rb.Core.Entities;

/// A reusable header/contact profile. A user can keep several (e.g. "Professional", "Freelance")
/// and pick one per resume variant.
public class Profile : OwnedEntity
{
    public string Label { get; set; } = "Default";

    public string FullName { get; set; } = string.Empty;
    public string? Headline { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Location { get; set; }
    public string? Website { get; set; }
    public string? PhotoUrl { get; set; }
    public DateOnly? DateOfBirth { get; set; }

    /// Ordered list of social/profile links (LinkedIn, GitHub, …). Persisted as a single jsonb
    /// column (owned collection mapped with ToJson), since it is small and owned by one profile.
    public List<SocialLink> SocialLinks { get; set; } = new();
}

/// One social/profile link. <see cref="Platform"/> is a lowercase key from the curated catalog
/// (linkedin, github, x, …) used to pick the brand icon; unknown keys fall back to a generic icon.
public class SocialLink
{
    public string Platform { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
}

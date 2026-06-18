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
    public string? LinkedInUrl { get; set; }
    public string? PhotoUrl { get; set; }
    public DateOnly? DateOfBirth { get; set; }
}

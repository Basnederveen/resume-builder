namespace Rb.Core.Entities;

/// A resume template = a Scriban HTML body + CSS. System templates (UserId == null) are read-only;
/// user templates are sanitized clones owned by a user.
public class ResumeTemplate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }          // null = system template
    public string Name { get; set; } = string.Empty;
    public string Html { get; set; } = string.Empty;
    public string Css { get; set; } = string.Empty;
    public bool IsSystem { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

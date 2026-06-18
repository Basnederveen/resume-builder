namespace Rb.Core.Entities;

public enum ContentBlockType { Bullet, Summary, Paragraph, Achievement }

/// What a ContentBlock hangs off. Standalone = reusable, not tied to one item.
public enum ContentOwnerType { Standalone, Experience, Project, Education }

public class Experience : OwnedEntity
{
    public string Company { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Location { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; } // null = present
    public string? EmploymentType { get; set; }
}

public class Project : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Client { get; set; }
    public string? Url { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string? Summary { get; set; }
}

public class Education : OwnedEntity
{
    public string School { get; set; } = string.Empty;
    public string? Degree { get; set; }
    public string? Field { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string? Notes { get; set; }
}

public class Skill : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Category { get; set; }
    public string? Level { get; set; }
}

public class Tag : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public List<ContentBlock> Blocks { get; set; } = new();
}

/// A reusable piece of content (bullet, summary, ...). Bullets are attached to one or more
/// experiences/projects via BlockLink, so the same bullet can be reused in multiple sections.
public class ContentBlock : OwnedEntity
{
    public ContentBlockType Type { get; set; } = ContentBlockType.Bullet;
    public string Text { get; set; } = string.Empty;
    public List<Tag> Tags { get; set; } = new();
    public List<BlockLink> Links { get; set; } = new();
}

/// Attaches a ContentBlock to an owner (Experience/Project). Many links per block = reuse.
public class BlockLink : OwnedEntity
{
    public Guid BlockId { get; set; }
    public ContentBlock? Block { get; set; }
    public ContentOwnerType OwnerType { get; set; } = ContentOwnerType.Experience;
    public Guid OwnerId { get; set; }
}

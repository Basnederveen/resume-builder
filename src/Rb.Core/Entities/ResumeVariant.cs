namespace Rb.Core.Entities;

/// The kind of library item a variant line points back to (traceability).
/// BulletLink -> a BlockLink (a bullet attached to an experience/project).
/// Summary    -> a standalone ContentBlock used at the top of the resume.
public enum ResumeItemType { Experience, Project, Education, Skill, BulletLink, Summary }

public class ResumeVariant : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public string? TargetRole { get; set; }
    public string? TargetCompany { get; set; }
    public Guid? TemplateId { get; set; }
    public Guid? StylePresetId { get; set; }   // when set, the linked preset governs template + theme
    public Guid? ProfileId { get; set; }   // which Profile header to use; null = first available
    public string? ThemeJson { get; set; }
    public string? OverrideHeadline { get; set; }

    public List<ResumeVariantItem> Items { get; set; } = new();
}

/// One library item's inclusion in a variant. Never mutates the source item:
/// OverrideText (when set) shadows the source block's text for this variant only.
public class ResumeVariantItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid VariantId { get; set; }
    public ResumeItemType ItemType { get; set; }
    public Guid ItemId { get; set; }      // -> source library entity (Experience/Block/etc.)
    public bool IsIncluded { get; set; } = true;
    public int SortOrder { get; set; }
    public string? OverrideText { get; set; }

    public ResumeVariant? Variant { get; set; }
}

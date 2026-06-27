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

    /// Free-placed overlay blocks (text, image, divider, icon/shape) rendered on top of the template
    /// skin. Persisted as a single jsonb column (owned collection mapped with ToJson) — small, owned
    /// by one variant, always loaded/saved together. Empty = the resume renders exactly as before.
    public List<CustomBlock> CustomBlocks { get; set; } = new();
}

/// One free-placed overlay block. Geometry is in millimetres relative to the document top-left
/// (the A4 paper origin), so it lands identically in the scaled preview iframe and the Playwright PDF.
/// <see cref="PageIndex"/> is editor metadata only (page-guide convenience); the renderer uses <see cref="Y"/>.
public class CustomBlock
{
    // NOT named "Id"/"CustomBlockId" on purpose: this type is a JSON-mapped owned collection, which
    // must use EF's implicit ordinal key. Uid is a plain data field — a stable client id surfaced as
    // CustomBlockDto.Id so selection survives the autosave→refetch cycle.
    public Guid Uid { get; set; } = Guid.NewGuid();
    public string Type { get; set; } = "text";   // text | image | divider | icon

    // Geometry — millimetres, document-top-relative.
    public double X { get; set; }
    public double Y { get; set; }
    public double Width { get; set; }
    public double Height { get; set; }
    public int PageIndex { get; set; }
    public int Z { get; set; }
    public double Rotation { get; set; }          // degrees
    public double Opacity { get; set; } = 1.0;    // 0..1

    // Text
    public string? Text { get; set; }
    public string? FontFamily { get; set; }
    public double? FontSizePt { get; set; }
    public string? FontWeight { get; set; }       // 400 | 500 | 600 | 700 | normal | bold
    public string? Color { get; set; }            // #rrggbb
    public string? Align { get; set; }            // left | center | right
    public string? BackgroundColor { get; set; }

    // Image
    public string? ImageUrl { get; set; }
    public string? ObjectFit { get; set; }        // cover | contain
    public double? BorderRadius { get; set; }     // mm

    // Divider / Icon-Shape
    public string? Shape { get; set; }            // line | rect | circle | triangle
    public double? StrokeWidth { get; set; }      // mm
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

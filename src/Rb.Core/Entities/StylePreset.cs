namespace Rb.Core.Entities;

/// A reusable visual style: a base layout (ResumeTemplate) + a theme map (colors/fonts/spacing)
/// serialized as ThemeJson. Owned by a user and linked from variants; editing a preset cascades
/// live to every variant that references it.
public class StylePreset : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public Guid BaseTemplateId { get; set; }
    public string ThemeJson { get; set; } = "{}";
}

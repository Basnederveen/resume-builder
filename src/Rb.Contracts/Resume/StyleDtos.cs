namespace Rb.Contracts.Resume;

/// Summary of a style preset for lists.
public record StylePresetDto(Guid Id, string Name, Guid BaseTemplateId);

/// Full style preset including its theme map (JSON string).
public record StylePresetDetailDto(Guid Id, string Name, Guid BaseTemplateId, string ThemeJson);

/// Create/update payload for a style preset.
public record SaveStylePresetRequest(string Name, Guid BaseTemplateId, string ThemeJson);

/// Stateless preview request: render the built-in sample resume with this layout + theme.
public record StylePreviewRequest(Guid BaseTemplateId, string ThemeJson);

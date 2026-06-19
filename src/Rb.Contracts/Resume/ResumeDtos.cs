namespace Rb.Contracts.Resume;

// ----- Variant meta -----
public record VariantDto(Guid Id, string Name, string? TargetRole, string? TargetCompany,
    Guid? TemplateId, Guid? StylePresetId, Guid? ProfileId, string? ThemeJson, string? OverrideHeadline, int SortOrder);

public record VariantInput(string Name, string? TargetRole, string? TargetCompany,
    Guid? TemplateId, Guid? StylePresetId, Guid? ProfileId, string? ThemeJson, string? OverrideHeadline);

// ----- Variant composition (for the workspace tree) -----
public record VariantItemView(Guid Id, string ItemType, Guid ItemId, bool IsIncluded,
    int SortOrder, string? OverrideText, string? SourceText, string Label,
    string? OwnerType, Guid? OwnerId);

public record VariantDetailDto(VariantDto Variant, IReadOnlyList<VariantItemView> Items);

public record VariantItemUpdate(bool? IsIncluded, int? SortOrder, string? OverrideText);

// ----- Resolved resume (preview + PDF input) -----
public record ResolvedSocialLink(string Platform, string Label, string Url, string IconSvg);

public record ResolvedProfile(string FullName, string? Headline, string? Email, string? Phone,
    string? Location, string? Website, IReadOnlyList<ResolvedSocialLink> SocialLinks, string? PhotoUrl);

public record ResolvedExperience(string Company, string Role, string? Location,
    string? StartDate, string? EndDate, IReadOnlyList<string> Bullets);

public record ResolvedProject(string Name, string? Client, string? Url,
    string? StartDate, string? EndDate, string? Summary, IReadOnlyList<string> Bullets);

public record ResolvedEducation(string School, string? Degree, string? Field,
    string? StartDate, string? EndDate, string? Notes);

public record ResolvedSkill(string Name, string? Category, string? Level);

public record ResolvedResume(
    ResolvedProfile Profile,
    string? Summary,
    IReadOnlyList<ResolvedExperience> Experiences,
    IReadOnlyList<ResolvedProject> Projects,
    IReadOnlyList<ResolvedEducation> Education,
    IReadOnlyList<ResolvedSkill> Skills);

namespace Rb.Contracts.Library;

// ----- Experience -----
public record ExperienceDto(Guid Id, string Company, string Role, string? Location,
    DateOnly? StartDate, DateOnly? EndDate, string? EmploymentType, int SortOrder);
public record ExperienceInput(string Company, string Role, string? Location,
    DateOnly? StartDate, DateOnly? EndDate, string? EmploymentType);

// ----- Project -----
public record ProjectDto(Guid Id, string Name, string? Client, string? Url,
    DateOnly? StartDate, DateOnly? EndDate, string? Summary, int SortOrder);
public record ProjectInput(string Name, string? Client, string? Url,
    DateOnly? StartDate, DateOnly? EndDate, string? Summary);

// ----- Education -----
public record EducationDto(Guid Id, string School, string? Degree, string? Field,
    DateOnly? StartDate, DateOnly? EndDate, string? Notes, int SortOrder);
public record EducationInput(string School, string? Degree, string? Field,
    DateOnly? StartDate, DateOnly? EndDate, string? Notes);

// ----- Skill -----
public record SkillDto(Guid Id, string Name, string? Category, string? Level, int SortOrder);
public record SkillInput(string Name, string? Category, string? Level);

// ----- Tag -----
public record TagDto(Guid Id, string Name, int SortOrder);
public record TagInput(string Name);

// ----- ContentBlock (shared pool; no owner) -----
public record ContentBlockDto(Guid Id, string Type, string Text, int SortOrder, IReadOnlyList<TagDto> Tags);
public record ContentBlockInput(string Type, string Text, IReadOnlyList<Guid>? TagIds);

// ----- BlockLink (attaches a block to an experience/project; many per block = reuse) -----
public record BlockLinkDto(Guid Id, Guid BlockId, string Text, string Type, string OwnerType, Guid OwnerId, int SortOrder);
public record LinkAuthorInput(string OwnerType, Guid OwnerId, string Text, string? Type);
public record LinkAttachInput(string OwnerType, Guid OwnerId, Guid BlockId);

// ----- Reorder -----
public record ReorderRequest(IReadOnlyList<Guid> OrderedIds);

using Rb.Contracts.Resume;
using Rb.Core.Entities;

namespace Rb.Core.Resume;

/// Pure function: turns a variant + the user's library into a structured resume.
/// Used by BOTH preview and PDF so they never diverge. Never mutates source content.
public static class ResumeResolver
{
    public static ResolvedResume Resolve(
        ResumeVariant variant,
        Profile? profile,
        IReadOnlyList<Experience> experiences,
        IReadOnlyList<Project> projects,
        IReadOnlyList<Education> education,
        IReadOnlyList<Skill> skills,
        IReadOnlyList<ContentBlock> blocks)
    {
        var items = variant.Items.ToDictionary(i => (i.ItemType, i.ItemId));

        ResumeVariantItem? Item(ResumeItemType t, Guid id) => items.GetValueOrDefault((t, id));
        bool Included(ResumeItemType t, Guid id) => Item(t, id)?.IsIncluded ?? false;
        int Order(ResumeItemType t, Guid id) => Item(t, id)?.SortOrder ?? int.MaxValue;
        string BlockText(ContentBlock b) => Item(ResumeItemType.Block, b.Id)?.OverrideText is { } o && o.Length > 0
            ? o : b.Text;

        IReadOnlyList<string> BulletsFor(ContentOwnerType ownerType, Guid ownerId) => blocks
            .Where(b => b.OwnerType == ownerType && b.OwnerId == ownerId
                        && b.Type == ContentBlockType.Bullet && Included(ResumeItemType.Block, b.Id))
            .OrderBy(b => Order(ResumeItemType.Block, b.Id))
            .Select(BlockText)
            .ToList();

        var summary = blocks
            .Where(b => b.Type == ContentBlockType.Summary && Included(ResumeItemType.Block, b.Id))
            .OrderBy(b => Order(ResumeItemType.Block, b.Id))
            .Select(BlockText)
            .FirstOrDefault();

        var resolvedExp = experiences
            .Where(e => Included(ResumeItemType.Experience, e.Id))
            .OrderBy(e => Order(ResumeItemType.Experience, e.Id))
            .Select(e => new ResolvedExperience(e.Company, e.Role, e.Location,
                Fmt(e.StartDate), Fmt(e.EndDate), BulletsFor(ContentOwnerType.Experience, e.Id)))
            .ToList();

        var resolvedProj = projects
            .Where(p => Included(ResumeItemType.Project, p.Id))
            .OrderBy(p => Order(ResumeItemType.Project, p.Id))
            .Select(p => new ResolvedProject(p.Name, p.Client, p.Url,
                Fmt(p.StartDate), Fmt(p.EndDate), p.Summary, BulletsFor(ContentOwnerType.Project, p.Id)))
            .ToList();

        var resolvedEdu = education
            .Where(e => Included(ResumeItemType.Education, e.Id))
            .OrderBy(e => Order(ResumeItemType.Education, e.Id))
            .Select(e => new ResolvedEducation(e.School, e.Degree, e.Field, Fmt(e.StartDate), Fmt(e.EndDate), e.Notes))
            .ToList();

        var resolvedSkills = skills
            .Where(s => Included(ResumeItemType.Skill, s.Id))
            .OrderBy(s => Order(ResumeItemType.Skill, s.Id))
            .Select(s => new ResolvedSkill(s.Name, s.Category, s.Level))
            .ToList();

        var rp = new ResolvedProfile(
            profile?.FullName ?? string.Empty,
            variant.OverrideHeadline ?? profile?.Headline,
            profile?.Email, profile?.Phone, profile?.Location, profile?.Website,
            profile?.LinkedInUrl, profile?.PhotoUrl);

        return new ResolvedResume(rp, summary, resolvedExp, resolvedProj, resolvedEdu, resolvedSkills);
    }

    private static string? Fmt(DateOnly? d) => d?.ToString("yyyy-MM-dd");
}

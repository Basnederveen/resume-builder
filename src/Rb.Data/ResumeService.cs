using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Resume;
using Rb.Core.Entities;
using Rb.Core.Resume;

namespace Rb.Data;

public sealed class ResumeService(ResumeDbContext db) : IResumeService
{
    public async Task<ResolvedResume?> GetResolvedAsync(Guid userId, Guid variantId, CancellationToken ct = default)
    {
        var variant = await LoadVariantAsync(userId, variantId, ct);
        return variant is null ? null : await ResolveAsync(userId, variant, ct);
    }

    public async Task<string?> GetRenderedHtmlAsync(Guid userId, Guid variantId, CancellationToken ct = default)
    {
        var variant = await LoadVariantAsync(userId, variantId, ct);
        if (variant is null) return null;

        var resolved = await ResolveAsync(userId, variant, ct);

        // A linked style preset governs both the layout and the theme (live link). When absent,
        // fall back to the variant's own template + theme — unchanged from before this feature.
        var effectiveTemplateId = variant.TemplateId;
        var effectiveThemeJson = variant.ThemeJson;
        if (variant.StylePresetId is { } presetId)
        {
            var preset = await db.StylePresets
                .FirstOrDefaultAsync(p => p.Id == presetId && p.UserId == userId, ct);
            if (preset is not null)
            {
                effectiveTemplateId = preset.BaseTemplateId;
                effectiveThemeJson = preset.ThemeJson;
            }
        }

        var template = effectiveTemplateId is { } tid
            ? await db.Templates.FirstOrDefaultAsync(t => t.Id == tid && (t.UserId == null || t.UserId == userId), ct)
            : null;
        template ??= await db.Templates.FirstOrDefaultAsync(t => t.Id == SystemTemplates.DefaultId, ct)
                     ?? SystemTemplates.Default();

        return TemplateRenderer.Render(template.Html, template.Css, resolved, effectiveThemeJson, variant.CustomBlocks);
    }

    private Task<ResumeVariant?> LoadVariantAsync(Guid userId, Guid variantId, CancellationToken ct) =>
        db.ResumeVariants.Include(v => v.Items)
            .FirstOrDefaultAsync(v => v.UserId == userId && v.Id == variantId, ct);

    private async Task<ResolvedResume> ResolveAsync(Guid userId, ResumeVariant variant, CancellationToken ct)
    {
        var profiles = await db.Profiles.Where(p => p.UserId == userId)
            .OrderBy(p => p.SortOrder).ToListAsync(ct);
        var profile = profiles.FirstOrDefault(p => p.Id == variant.ProfileId) ?? profiles.FirstOrDefault();
        var experiences = await db.Experiences.Where(e => e.UserId == userId).ToListAsync(ct);
        var projects = await db.Projects.Where(e => e.UserId == userId).ToListAsync(ct);
        var education = await db.Education.Where(e => e.UserId == userId).ToListAsync(ct);
        var skills = await db.Skills.Where(e => e.UserId == userId).ToListAsync(ct);
        var blocks = await db.ContentBlocks.Where(e => e.UserId == userId).ToListAsync(ct);
        var links = await db.BlockLinks.Where(e => e.UserId == userId).ToListAsync(ct);
        return ResumeResolver.Resolve(variant, profile, experiences, projects, education, skills, blocks, links);
    }
}

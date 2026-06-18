using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Admin;
using Rb.Core.Entities;
using Rb.Core.Resume;
using Rb.Data;

namespace Rb.Api.Services.Admin;

public sealed class AdminTemplatesService(ResumeDbContext db) : IAdminTemplatesService
{
    public async Task<IReadOnlyList<AdminTemplateDto>> ListAsync(CancellationToken ct = default) =>
        await db.Templates
            .OrderByDescending(t => t.IsSystem).ThenBy(t => t.Name)
            .Select(t => new AdminTemplateDto(t.Id, t.Name, t.IsSystem, t.UserId, t.CreatedAt,
                t.Id == SystemTemplates.DefaultId || t.Id == SystemTemplates.ModernId || t.Id == SystemTemplates.MinimalId))
            .ToListAsync(ct);

    public async Task<AdminTemplateDetailDto?> GetAsync(Guid id, CancellationToken ct = default)
    {
        var t = await db.Templates.FirstOrDefaultAsync(x => x.Id == id, ct);
        return t is null ? null : ToDetail(t);
    }

    public async Task<AdminTemplateDetailDto> CreateAsync(AdminTemplateInput input, CancellationToken ct = default)
    {
        var template = new ResumeTemplate
        {
            UserId = null,
            IsSystem = true,
            Name = (input.Name ?? string.Empty).Trim(),
            Html = input.Html ?? string.Empty,
            Css = input.Css ?? string.Empty,
        };
        db.Templates.Add(template);
        await db.SaveChangesAsync(ct);
        return ToDetail(template);
    }

    public async Task<AdminTemplateDetailDto?> UpdateAsync(Guid id, AdminTemplateInput input, CancellationToken ct = default)
    {
        if (IAdminTemplatesService.IsBuiltIn(id))
            throw new InvalidOperationException("Built-in templates are managed in code and cannot be edited.");

        var template = await db.Templates.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (template is null) return null;

        template.Name = (input.Name ?? string.Empty).Trim();
        template.Html = input.Html ?? string.Empty;
        template.Css = input.Css ?? string.Empty;
        await db.SaveChangesAsync(ct);
        return ToDetail(template);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        if (IAdminTemplatesService.IsBuiltIn(id))
            throw new InvalidOperationException("Built-in templates are managed in code and cannot be deleted.");

        var template = await db.Templates.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (template is null) return false;

        db.Templates.Remove(template);
        await db.SaveChangesAsync(ct);
        return true;
    }

    public AdminTemplateValidationResult Validate(AdminTemplateInput input)
    {
        var result = Preview(input);
        return new AdminTemplateValidationResult(result.Ok, result.Error);
    }

    public AdminTemplatePreviewResult Preview(AdminTemplateInput input)
    {
        try
        {
            var html = TemplateRenderer.Render(input.Html ?? string.Empty, input.Css ?? string.Empty, SampleResume.Build(), themeJson: null);
            return new AdminTemplatePreviewResult(true, null, html);
        }
        catch (InvalidOperationException ex)
        {
            // TemplateRenderer wraps Fluid parse errors as "Template parse error: ...".
            return new AdminTemplatePreviewResult(false, ex.Message, null);
        }
    }

    private static AdminTemplateDetailDto ToDetail(ResumeTemplate t) =>
        new(t.Id, t.Name, t.Html, t.Css, t.IsSystem, t.UserId, t.CreatedAt, IAdminTemplatesService.IsBuiltIn(t.Id));
}

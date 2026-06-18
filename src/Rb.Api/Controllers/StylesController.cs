using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Resume;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Core.Resume;
using Rb.Data;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/styles")]
public sealed class StylesController(ResumeDbContext db, ICurrentUser me) : ControllerBase
{
    private IQueryable<StylePreset> Owned => db.StylePresets.Where(p => p.UserId == me.UserId);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<StylePresetDto>>> List()
    {
        var items = await Owned.OrderBy(p => p.Name)
            .Select(p => new StylePresetDto(p.Id, p.Name, p.BaseTemplateId))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<StylePresetDetailDto>> Get(Guid id)
    {
        var p = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        return p is null ? NotFound() : Ok(ToDetail(p));
    }

    [HttpPost]
    public async Task<ActionResult<StylePresetDetailDto>> Create(SaveStylePresetRequest input)
    {
        if (!await IsUsableTemplate(input.BaseTemplateId))
            return BadRequest("Unknown base template.");

        var p = new StylePreset
        {
            UserId = me.UserId,
            Name = string.IsNullOrWhiteSpace(input.Name) ? "Untitled style" : input.Name.Trim(),
            BaseTemplateId = input.BaseTemplateId,
            ThemeJson = string.IsNullOrWhiteSpace(input.ThemeJson) ? "{}" : input.ThemeJson,
        };
        db.StylePresets.Add(p);
        await db.SaveChangesAsync();
        return Ok(ToDetail(p));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StylePresetDetailDto>> Update(Guid id, SaveStylePresetRequest input)
    {
        var p = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (p is null) return NotFound();
        if (!await IsUsableTemplate(input.BaseTemplateId))
            return BadRequest("Unknown base template.");

        p.Name = string.IsNullOrWhiteSpace(input.Name) ? "Untitled style" : input.Name.Trim();
        p.BaseTemplateId = input.BaseTemplateId;
        p.ThemeJson = string.IsNullOrWhiteSpace(input.ThemeJson) ? "{}" : input.ThemeJson;
        p.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(ToDetail(p));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var p = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (p is null) return NotFound();

        // Variants linking this preset fall back to their own template (graceful, not blocked).
        var linked = await db.ResumeVariants.Where(v => v.UserId == me.UserId && v.StylePresetId == id).ToListAsync();
        foreach (var v in linked) v.StylePresetId = null;

        db.StylePresets.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("preview")]
    public async Task<IActionResult> Preview(StylePreviewRequest input)
    {
        var template = await ResolveTemplate(input.BaseTemplateId);
        if (template is null) return BadRequest("Unknown base template.");

        var html = TemplateRenderer.Render(template.Html, template.Css, SampleResume.Resolved, input.ThemeJson);
        return Content(html, "text/html");
    }

    // ---- helpers ----
    // A base template is usable if it is a system template or owned by the caller.
    private Task<bool> IsUsableTemplate(Guid templateId) =>
        db.Templates.AnyAsync(t => t.Id == templateId && (t.UserId == null || t.UserId == me.UserId));

    private Task<ResumeTemplate?> ResolveTemplate(Guid templateId) =>
        db.Templates.FirstOrDefaultAsync(t => t.Id == templateId && (t.UserId == null || t.UserId == me.UserId));

    private static StylePresetDetailDto ToDetail(StylePreset p) =>
        new(p.Id, p.Name, p.BaseTemplateId, p.ThemeJson);
}

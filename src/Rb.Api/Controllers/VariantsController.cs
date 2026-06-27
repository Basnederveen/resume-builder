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
[Route("api/v1/variants")]
public sealed class VariantsController(ResumeDbContext db, ICurrentUser me, IResumeService resume) : ControllerBase
{
    private IQueryable<ResumeVariant> Owned => db.ResumeVariants.Where(v => v.UserId == me.UserId);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VariantDto>>> List()
    {
        var items = await Owned.OrderBy(v => v.SortOrder).ThenBy(v => v.CreatedAt).ToListAsync();
        return Ok(items.Select(ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<VariantDto>> Create(VariantInput input)
    {
        var v = new ResumeVariant
        {
            UserId = me.UserId,
            Name = string.IsNullOrWhiteSpace(input.Name) ? "Untitled" : input.Name.Trim(),
            TargetRole = input.TargetRole,
            TargetCompany = input.TargetCompany,
            TemplateId = input.TemplateId,
            StylePresetId = input.StylePresetId,
            ProfileId = input.ProfileId ?? await db.Profiles.Where(p => p.UserId == me.UserId)
                .OrderBy(p => p.SortOrder).Select(p => (Guid?)p.Id).FirstOrDefaultAsync(),
            ThemeJson = input.ThemeJson,
            OverrideHeadline = input.OverrideHeadline,
            SortOrder = (await Owned.MaxAsync(x => (int?)x.SortOrder) ?? -1) + 1,
        };
        ApplyBlocks(v, input.CustomBlocks);
        v.Items.AddRange(await BuildItemsFromLibrary());
        db.ResumeVariants.Add(v);
        await db.SaveChangesAsync();
        return Ok(ToDto(v));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<VariantDetailDto>> Get(Guid id)
    {
        var v = await Owned.Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id);
        if (v is null) return NotFound();

        var (expLabel, projLabel, eduLabel, skillLabel) = await LoadLabelMaps();
        var linksById = await db.BlockLinks.Include(l => l.Block).Where(l => l.UserId == me.UserId)
            .ToDictionaryAsync(l => l.Id);
        var blocksById = await db.ContentBlocks.Where(b => b.UserId == me.UserId)
            .ToDictionaryAsync(b => b.Id);

        string Label(ResumeVariantItem it) => it.ItemType switch
        {
            ResumeItemType.Experience => expLabel.GetValueOrDefault(it.ItemId, "(deleted experience)"),
            ResumeItemType.Project => projLabel.GetValueOrDefault(it.ItemId, "(deleted project)"),
            ResumeItemType.Education => eduLabel.GetValueOrDefault(it.ItemId, "(deleted education)"),
            ResumeItemType.Skill => skillLabel.GetValueOrDefault(it.ItemId, "(deleted skill)"),
            ResumeItemType.BulletLink => Truncate(linksById.TryGetValue(it.ItemId, out var l) ? l.Block?.Text ?? "" : "(detached)"),
            ResumeItemType.Summary => Truncate(blocksById.TryGetValue(it.ItemId, out var b) ? b.Text : "(deleted)"),
            _ => "(unknown)",
        };

        var views = v.Items
            .OrderBy(i => i.ItemType).ThenBy(i => i.SortOrder)
            .Select(i =>
            {
                string? sourceText = null, ownerType = null;
                Guid? ownerId = null;
                if (i.ItemType == ResumeItemType.BulletLink && linksById.TryGetValue(i.ItemId, out var l))
                {
                    sourceText = l.Block?.Text;
                    ownerType = l.OwnerType.ToString();
                    ownerId = l.OwnerId;
                }
                else if (i.ItemType == ResumeItemType.Summary && blocksById.TryGetValue(i.ItemId, out var b))
                {
                    sourceText = b.Text;
                    ownerType = "Standalone";
                }
                return new VariantItemView(i.Id, i.ItemType.ToString(), i.ItemId, i.IsIncluded,
                    i.SortOrder, i.OverrideText, sourceText, Label(i), ownerType, ownerId);
            })
            .ToList();

        return Ok(new VariantDetailDto(ToDto(v), views));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<VariantDto>> Update(Guid id, VariantInput input)
    {
        var v = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (v is null) return NotFound();
        v.Name = input.Name.Trim();
        v.TargetRole = input.TargetRole;
        v.TargetCompany = input.TargetCompany;
        v.TemplateId = input.TemplateId;
        v.StylePresetId = input.StylePresetId;
        v.ProfileId = input.ProfileId;
        v.ThemeJson = input.ThemeJson;
        v.OverrideHeadline = input.OverrideHeadline;
        ApplyBlocks(v, input.CustomBlocks);
        v.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(ToDto(v));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var v = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (v is null) return NotFound();
        v.DeletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> UpdateItem(Guid id, Guid itemId, VariantItemUpdate patch)
    {
        var v = await Owned.Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id);
        var item = v?.Items.FirstOrDefault(i => i.Id == itemId);
        if (item is null) return NotFound();
        if (patch.IsIncluded.HasValue) item.IsIncluded = patch.IsIncluded.Value;
        if (patch.SortOrder.HasValue) item.SortOrder = patch.SortOrder.Value;
        if (patch.OverrideText is not null)
            item.OverrideText = patch.OverrideText.Length == 0 ? null : patch.OverrideText;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("{id:guid}/resolved")]
    public async Task<ActionResult<ResolvedResume>> Resolved(Guid id)
    {
        var resolved = await resume.GetResolvedAsync(me.UserId, id);
        return resolved is null ? NotFound() : Ok(resolved);
    }

    [HttpGet("{id:guid}/render")]
    public async Task<IActionResult> Render(Guid id)
    {
        var html = await resume.GetRenderedHtmlAsync(me.UserId, id);
        return html is null ? NotFound() : Content(html, "text/html");
    }

    // ---- helpers ----
    private async Task<List<ResumeVariantItem>> BuildItemsFromLibrary()
    {
        var items = new List<ResumeVariantItem>();
        void Add(ResumeItemType t, Guid id, int order) =>
            items.Add(new ResumeVariantItem { ItemType = t, ItemId = id, IsIncluded = true, SortOrder = order });

        foreach (var e in await db.Experiences.Where(x => x.UserId == me.UserId).ToListAsync())
            Add(ResumeItemType.Experience, e.Id, e.SortOrder);
        foreach (var p in await db.Projects.Where(x => x.UserId == me.UserId).ToListAsync())
            Add(ResumeItemType.Project, p.Id, p.SortOrder);
        foreach (var ed in await db.Education.Where(x => x.UserId == me.UserId).ToListAsync())
            Add(ResumeItemType.Education, ed.Id, ed.SortOrder);
        foreach (var s in await db.Skills.Where(x => x.UserId == me.UserId).ToListAsync())
            Add(ResumeItemType.Skill, s.Id, s.SortOrder);
        foreach (var l in await db.BlockLinks.Where(x => x.UserId == me.UserId).ToListAsync())
            Add(ResumeItemType.BulletLink, l.Id, l.SortOrder);
        foreach (var b in await db.ContentBlocks.Where(x => x.UserId == me.UserId && x.Type == ContentBlockType.Summary).ToListAsync())
            Add(ResumeItemType.Summary, b.Id, b.SortOrder);
        return items;
    }

    private async Task<(Dictionary<Guid, string> exp, Dictionary<Guid, string> proj,
        Dictionary<Guid, string> edu, Dictionary<Guid, string> skill)> LoadLabelMaps()
    {
        var exp = await db.Experiences.Where(x => x.UserId == me.UserId)
            .ToDictionaryAsync(x => x.Id, x => $"{x.Role} · {x.Company}");
        var proj = await db.Projects.Where(x => x.UserId == me.UserId)
            .ToDictionaryAsync(x => x.Id, x => x.Name);
        var edu = await db.Education.Where(x => x.UserId == me.UserId)
            .ToDictionaryAsync(x => x.Id, x => x.School);
        var skill = await db.Skills.Where(x => x.UserId == me.UserId)
            .ToDictionaryAsync(x => x.Id, x => x.Name);
        return (exp, proj, edu, skill);
    }

    private static string Truncate(string s) => s.Length <= 80 ? s : s[..77] + "…";

    // Replace the variant's overlay blocks wholesale (owned jsonb collection), clamping geometry to
    // sane ranges. Content is also escaped/allow-listed at render time (CustomBlockRenderer); this is
    // defense in depth so persisted data can never be wildly out of range.
    private static void ApplyBlocks(ResumeVariant v, IReadOnlyList<CustomBlockDto>? blocks)
    {
        v.CustomBlocks.Clear();
        if (blocks is null) return;
        foreach (var b in blocks) v.CustomBlocks.Add(ToBlockEntity(b));
    }

    private static double Clamp(double v, double lo, double hi) =>
        double.IsNaN(v) ? lo : Math.Min(hi, Math.Max(lo, v));

    private static CustomBlock ToBlockEntity(CustomBlockDto d) => new()
    {
        Uid = d.Id == Guid.Empty ? Guid.NewGuid() : d.Id,
        Type = d.Type is "text" or "image" or "divider" or "icon" ? d.Type : "text",
        X = Clamp(d.X, -1000, 2000),
        Y = Clamp(d.Y, -1000, 5000),
        Width = Clamp(d.Width, 0, 2000),
        Height = Clamp(d.Height, 0, 5000),
        PageIndex = Math.Clamp(d.PageIndex, 0, 100),
        Z = Math.Clamp(d.Z, 0, 10000),
        Rotation = Clamp(d.Rotation, -360, 360),
        Opacity = Clamp(d.Opacity, 0, 1),
        Text = d.Text,
        FontFamily = d.FontFamily,
        FontSizePt = d.FontSizePt,
        FontWeight = d.FontWeight,
        Color = d.Color,
        Align = d.Align,
        BackgroundColor = d.BackgroundColor,
        ImageUrl = d.ImageUrl,
        ObjectFit = d.ObjectFit,
        BorderRadius = d.BorderRadius,
        Shape = d.Shape,
        StrokeWidth = d.StrokeWidth,
    };

    private static CustomBlockDto ToBlockDto(CustomBlock b) => new(
        b.Uid, b.Type, b.X, b.Y, b.Width, b.Height, b.PageIndex, b.Z, b.Rotation, b.Opacity,
        b.Text, b.FontFamily, b.FontSizePt, b.FontWeight, b.Color, b.Align, b.BackgroundColor,
        b.ImageUrl, b.ObjectFit, b.BorderRadius, b.Shape, b.StrokeWidth);

    private static VariantDto ToDto(ResumeVariant v) => new(
        v.Id, v.Name, v.TargetRole, v.TargetCompany, v.TemplateId, v.StylePresetId, v.ProfileId, v.ThemeJson, v.OverrideHeadline, v.SortOrder,
        v.CustomBlocks.Select(ToBlockDto).ToList());
}

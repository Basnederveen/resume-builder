using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

/// The shared bullet/summary pool. Blocks have no owner; they're attached to experiences/projects
/// via BlockLink (see LinksController), so one block can be reused in many sections.
[Authorize]
[ApiController]
[Route("api/v1/library/blocks")]
public sealed class ContentBlocksController(ResumeDbContext db, ICurrentUser me) : ControllerBase
{
    private IQueryable<ContentBlock> Owned =>
        db.ContentBlocks.Include(b => b.Tags).Where(b => b.UserId == me.UserId);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ContentBlockDto>>> List([FromQuery] string? type)
    {
        var q = Owned;
        if (!string.IsNullOrWhiteSpace(type) && Enum.TryParse<ContentBlockType>(type, true, out var t))
            q = q.Where(b => b.Type == t);
        var items = await q.OrderBy(b => b.SortOrder).ThenBy(b => b.CreatedAt).ToListAsync();
        return Ok(items.Select(ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<ContentBlockDto>> Create(ContentBlockInput input)
    {
        var e = new ContentBlock { UserId = me.UserId };
        Apply(input, e);
        e.SortOrder = (await db.ContentBlocks.Where(b => b.UserId == me.UserId)
            .MaxAsync(b => (int?)b.SortOrder) ?? -1) + 1;
        await SyncTags(e, input.TagIds);
        db.ContentBlocks.Add(e);
        await db.SaveChangesAsync();
        return Ok(ToDto(e));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ContentBlockDto>> Update(Guid id, ContentBlockInput input)
    {
        var e = await Owned.FirstOrDefaultAsync(b => b.Id == id);
        if (e is null) return NotFound();
        Apply(input, e);
        e.UpdatedAt = DateTime.UtcNow;
        await SyncTags(e, input.TagIds);
        await db.SaveChangesAsync();
        return Ok(ToDto(e));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var e = await Owned.FirstOrDefaultAsync(b => b.Id == id);
        if (e is null) return NotFound();
        e.DeletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(ContentBlockInput i, ContentBlock e)
    {
        e.Type = Enum.TryParse<ContentBlockType>(i.Type, true, out var t) ? t : ContentBlockType.Bullet;
        e.Text = i.Text.Trim();
    }

    private async Task SyncTags(ContentBlock e, IReadOnlyList<Guid>? tagIds)
    {
        e.Tags.Clear();
        if (tagIds is null || tagIds.Count == 0) return;
        var tags = await db.Tags.Where(t => t.UserId == me.UserId && tagIds.Contains(t.Id)).ToListAsync();
        e.Tags.AddRange(tags);
    }

    private static ContentBlockDto ToDto(ContentBlock e) => new(
        e.Id, e.Type.ToString(), e.Text, e.SortOrder,
        e.Tags.Select(t => new TagDto(t.Id, t.Name, t.SortOrder)).ToList());
}

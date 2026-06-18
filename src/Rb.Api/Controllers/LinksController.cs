using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

/// Attaches bullets (ContentBlocks) to experiences/projects. A block can be linked to many owners,
/// so editing the block text updates it everywhere it's reused.
[Authorize]
[ApiController]
[Route("api/v1/library/links")]
public sealed class LinksController(ResumeDbContext db, ICurrentUser me) : ControllerBase
{
    private IQueryable<BlockLink> Owned => db.BlockLinks.Where(l => l.UserId == me.UserId);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BlockLinkDto>>> List(
        [FromQuery] string ownerType, [FromQuery] Guid ownerId)
    {
        if (!Enum.TryParse<ContentOwnerType>(ownerType, true, out var ot)) return BadRequest();
        var links = await Owned.Include(l => l.Block)
            .Where(l => l.OwnerType == ot && l.OwnerId == ownerId)
            .OrderBy(l => l.SortOrder).ThenBy(l => l.CreatedAt)
            .ToListAsync();
        return Ok(links.Select(ToDto).ToList());
    }

    /// Author a brand-new bullet and attach it in one call.
    [HttpPost("author")]
    public async Task<ActionResult<BlockLinkDto>> Author(LinkAuthorInput input)
    {
        if (!Enum.TryParse<ContentOwnerType>(input.OwnerType, true, out var ot)) return BadRequest();
        var type = Enum.TryParse<ContentBlockType>(input.Type, true, out var t) ? t : ContentBlockType.Bullet;

        var block = new ContentBlock { UserId = me.UserId, Type = type, Text = input.Text.Trim() };
        block.SortOrder = (await db.ContentBlocks.Where(b => b.UserId == me.UserId)
            .MaxAsync(b => (int?)b.SortOrder) ?? -1) + 1;
        db.ContentBlocks.Add(block);

        var link = await NewLink(block.Id, ot, input.OwnerId);
        link.Block = block;
        db.BlockLinks.Add(link);
        await db.SaveChangesAsync();
        return Ok(ToDto(link));
    }

    /// Attach an existing pool block to an owner (reuse).
    [HttpPost("attach")]
    public async Task<ActionResult<BlockLinkDto>> Attach(LinkAttachInput input)
    {
        if (!Enum.TryParse<ContentOwnerType>(input.OwnerType, true, out var ot)) return BadRequest();
        var block = await db.ContentBlocks.FirstOrDefaultAsync(b => b.Id == input.BlockId && b.UserId == me.UserId);
        if (block is null) return NotFound();

        var exists = await Owned.AnyAsync(l => l.BlockId == block.Id && l.OwnerType == ot && l.OwnerId == input.OwnerId);
        if (exists) return Conflict(new { error = "Already attached here." });

        var link = await NewLink(block.Id, ot, input.OwnerId);
        link.Block = block;
        db.BlockLinks.Add(link);
        await db.SaveChangesAsync();
        return Ok(ToDto(link));
    }

    /// Detach (removes only the link; the block stays in the pool).
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Detach(Guid id)
    {
        var link = await Owned.FirstOrDefaultAsync(l => l.Id == id);
        if (link is null) return NotFound();
        db.BlockLinks.Remove(link);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("order")]
    public async Task<IActionResult> Reorder(ReorderRequest req)
    {
        var links = await Owned.Where(l => req.OrderedIds.Contains(l.Id)).ToListAsync();
        var index = req.OrderedIds.Select((g, i) => (g, i)).ToDictionary(t => t.g, t => t.i);
        foreach (var l in links)
            if (index.TryGetValue(l.Id, out var idx)) l.SortOrder = idx;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<BlockLink> NewLink(Guid blockId, ContentOwnerType ot, Guid ownerId)
    {
        var max = await Owned.Where(l => l.OwnerType == ot && l.OwnerId == ownerId)
            .MaxAsync(l => (int?)l.SortOrder) ?? -1;
        return new BlockLink { UserId = me.UserId, BlockId = blockId, OwnerType = ot, OwnerId = ownerId, SortOrder = max + 1 };
    }

    private static BlockLinkDto ToDto(BlockLink l) => new(
        l.Id, l.BlockId, l.Block?.Text ?? string.Empty, (l.Block?.Type ?? ContentBlockType.Bullet).ToString(),
        l.OwnerType.ToString(), l.OwnerId, l.SortOrder);
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

/// Shared CRUD for user-owned, sortable, soft-deletable library entities.
/// Concrete controllers supply the route plus ToDto/Apply mapping.
[Authorize]
[ApiController]
public abstract class OwnedCrudController<TEntity, TDto, TInput>(ResumeDbContext db, ICurrentUser me)
    : ControllerBase
    where TEntity : OwnedEntity, new()
{
    protected readonly ResumeDbContext Db = db;
    protected readonly ICurrentUser Me = me;

    protected DbSet<TEntity> Set => Db.Set<TEntity>();
    protected IQueryable<TEntity> Owned => Set.Where(x => x.UserId == Me.UserId);

    protected abstract TDto ToDto(TEntity e);
    protected abstract void Apply(TInput input, TEntity e);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TDto>>> List()
    {
        var items = await Owned.OrderBy(x => x.SortOrder).ThenBy(x => x.CreatedAt).ToListAsync();
        return Ok(items.Select(ToDto).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TDto>> Get(Guid id)
    {
        var e = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        return e is null ? NotFound() : Ok(ToDto(e));
    }

    [HttpPost]
    public virtual async Task<ActionResult<TDto>> Create(TInput input)
    {
        var e = new TEntity { UserId = Me.UserId };
        Apply(input, e);
        e.SortOrder = (await Owned.MaxAsync(x => (int?)x.SortOrder) ?? -1) + 1;
        Set.Add(e);
        await Db.SaveChangesAsync();
        return Ok(ToDto(e));
    }

    [HttpPut("{id:guid}")]
    public virtual async Task<ActionResult<TDto>> Update(Guid id, TInput input)
    {
        var e = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (e is null) return NotFound();
        Apply(input, e);
        e.UpdatedAt = DateTime.UtcNow;
        await Db.SaveChangesAsync();
        return Ok(ToDto(e));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var e = await Owned.FirstOrDefaultAsync(x => x.Id == id);
        if (e is null) return NotFound();
        e.DeletedAt = DateTime.UtcNow;
        await Db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("order")]
    public async Task<IActionResult> Reorder(ReorderRequest req)
    {
        var items = await Owned.Where(x => req.OrderedIds.Contains(x.Id)).ToListAsync();
        var index = req.OrderedIds.Select((id, i) => (id, i)).ToDictionary(t => t.id, t => t.i);
        foreach (var it in items)
            if (index.TryGetValue(it.Id, out var idx)) it.SortOrder = idx;
        await Db.SaveChangesAsync();
        return NoContent();
    }
}

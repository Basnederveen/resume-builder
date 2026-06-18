using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Resume;
using Rb.Core.Auth;
using Rb.Data;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/templates")]
public sealed class TemplatesController(ResumeDbContext db, ICurrentUser me) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TemplateDto>>> List()
    {
        var items = await db.Templates
            .Where(t => t.UserId == null || t.UserId == me.UserId)
            .OrderByDescending(t => t.IsSystem).ThenBy(t => t.Name)
            .Select(t => new TemplateDto(t.Id, t.Name, t.IsSystem))
            .ToListAsync();
        return Ok(items);
    }
}

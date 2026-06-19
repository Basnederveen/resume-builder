using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rb.Api.Services.Admin;
using Rb.Contracts.Admin;

namespace Rb.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = "SystemAdmin")]
[Route("api/v1/admin/users")]
public sealed class AdminUsersController(IAdminUsersService users) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<AdminUserListItemDto>>> List(
        [FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 25, CancellationToken ct = default) =>
        Ok(await users.ListAsync(search, page, pageSize, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminUserDetailDto>> Get(Guid id, CancellationToken ct)
    {
        var detail = await users.GetAsync(id, ct);
        return detail is null ? NotFound() : Ok(detail);
    }

    [HttpPost("{id:guid}/credits")]
    public async Task<ActionResult<object>> AdjustCredits(Guid id, AdminAdjustCreditsRequest req, CancellationToken ct)
    {
        var balance = await users.AdjustCreditsAsync(id, req.Delta, ct);
        return balance is null ? NotFound() : Ok(new { aiCreditsBalance = balance.Value });
    }
}

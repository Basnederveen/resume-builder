using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rb.Api.Services.Admin;
using Rb.Contracts.Admin;

namespace Rb.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = "SystemAdmin")]
[Route("api/v1/admin/dashboard")]
public sealed class AdminDashboardController(IAdminDashboardService dashboard) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminDashboardStats>> Get(CancellationToken ct) =>
        Ok(await dashboard.GetStatsAsync(ct));
}

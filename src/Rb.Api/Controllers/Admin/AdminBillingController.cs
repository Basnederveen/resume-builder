using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rb.Api.Services.Admin;
using Rb.Contracts.Admin;

namespace Rb.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = "SystemAdmin")]
[Route("api/v1/admin/billing")]
public sealed class AdminBillingController(IAdminBillingService billing) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminBillingOverview>> Get(CancellationToken ct) =>
        Ok(await billing.GetOverviewAsync(ct));
}

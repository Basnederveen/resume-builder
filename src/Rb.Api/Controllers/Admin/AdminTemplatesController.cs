using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rb.Api.Services.Admin;
using Rb.Contracts.Admin;

namespace Rb.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = "SystemAdmin")]
[Route("api/v1/admin/templates")]
public sealed class AdminTemplatesController(IAdminTemplatesService templates) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminTemplateDto>>> List(CancellationToken ct) =>
        Ok(await templates.ListAsync(ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminTemplateDetailDto>> Get(Guid id, CancellationToken ct)
    {
        var t = await templates.GetAsync(id, ct);
        return t is null ? NotFound() : Ok(t);
    }

    [HttpPost]
    public async Task<ActionResult<AdminTemplateDetailDto>> Create(AdminTemplateInput input, CancellationToken ct)
    {
        var created = await templates.CreateAsync(input, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AdminTemplateDetailDto>> Update(Guid id, AdminTemplateInput input, CancellationToken ct)
    {
        try
        {
            var updated = await templates.UpdateAsync(id, input, ct);
            return updated is null ? NotFound() : Ok(updated);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        try
        {
            return await templates.DeleteAsync(id, ct) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("validate")]
    public ActionResult<AdminTemplateValidationResult> Validate(AdminTemplateInput input) =>
        Ok(templates.Validate(input));

    [HttpPost("preview")]
    public ActionResult<AdminTemplatePreviewResult> Preview(AdminTemplateInput input) =>
        Ok(templates.Preview(input));
}

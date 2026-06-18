using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Rb.Core.Auth;
using Rb.Core.Resume;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/export")]
public sealed class ExportController(IResumeService resume, IPdfRenderer pdf, ICurrentUser me) : ControllerBase
{
    [HttpGet("{id:guid}/pdf")]
    [EnableRateLimiting("pdf")]
    public async Task<IActionResult> Pdf(Guid id, CancellationToken ct)
    {
        var html = await resume.GetRenderedHtmlAsync(me.UserId, id, ct);
        if (html is null) return NotFound();
        var bytes = await pdf.RenderPdfAsync(html, ct);
        return File(bytes, "application/pdf", "resume.pdf");
    }
}

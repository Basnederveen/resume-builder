using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Rb.Contracts.Ai;
using Rb.Core.Ai;
using Rb.Core.Auth;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[EnableRateLimiting("ai")]
[Route("api/v1/ai")]
public sealed class AiController(ICurrentUser me, IAiResumeService ai) : ControllerBase
{
    // BYOK: a feature invoked without the user's Anthropic key set surfaces as MissingAiKeyException.
    // Map it to 409 + code "no_ai_key" so the client can prompt the user to add their key in settings.
    private ConflictObjectResult NoAiKey() => Conflict(new
    {
        error = "Add your Anthropic API key in account settings to use AI features.",
        code = "no_ai_key",
    });

    /// Rewrite one resume line for the variant's target role/company. Suggestion only —
    /// the client applies it via PUT api/v1/variants/{id}/items/{itemId}.
    [HttpPost("variants/{id:guid}/tailor-line")]
    public async Task<ActionResult<TailorLineResponse>> TailorLine(Guid id, TailorLineRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Text)) return BadRequest(new { error = "Text is required." });
        try
        {
            var r = await ai.TailorLineAsync(me.UserId, id, req, ct);
            return r is null ? NotFound() : Ok(r);
        }
        catch (MissingAiKeyException) { return NoAiKey(); }
    }

    /// Rewrite every included bullet in the variant. Suggestions only; client applies selectively.
    [HttpPost("variants/{id:guid}/tailor")]
    public async Task<ActionResult<TailorVariantResponse>> TailorVariant(Guid id, CancellationToken ct)
    {
        try
        {
            var r = await ai.TailorVariantAsync(me.UserId, id, ct);
            return r is null ? NotFound() : Ok(r);
        }
        catch (MissingAiKeyException) { return NoAiKey(); }
    }

    /// Chat with an assistant about this variant. Stateless — send the full history each call.
    [HttpPost("variants/{id:guid}/chat")]
    public async Task<ActionResult<AiChatResponse>> Chat(Guid id, AiChatRequest req, CancellationToken ct)
    {
        try
        {
            var r = await ai.ChatAsync(me.UserId, id, req, ct);
            return r is null ? NotFound() : Ok(r);
        }
        catch (MissingAiKeyException) { return NoAiKey(); }
    }

    /// Create a new variant tailored to a pasted job description.
    [HttpPost("variants/from-job")]
    public async Task<ActionResult<CreateFromJobResponse>> CreateFromJob(CreateFromJobRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.JobDescription)) return BadRequest(new { error = "JobDescription is required." });
        try
        {
            return Ok(await ai.CreateVariantFromJobAsync(me.UserId, req, ct));
        }
        catch (MissingAiKeyException) { return NoAiKey(); }
    }

    /// Per-user token usage totals.
    [HttpGet("usage")]
    public async Task<ActionResult<AiUsageSummary>> Usage(CancellationToken ct) =>
        Ok(await ai.GetUsageAsync(me.UserId, ct));

    /// Per-user usage detail: totals, breakdown by feature/model, and recent calls.
    [HttpGet("usage/detail")]
    public async Task<ActionResult<AiUsageDetail>> UsageDetail(CancellationToken ct) =>
        Ok(await ai.GetUsageDetailAsync(me.UserId, ct));
}

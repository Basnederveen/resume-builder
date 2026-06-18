using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Rb.Contracts.Ai;
using Rb.Core.Auth;
using Rb.Core.Billing;

namespace Rb.Api.Controllers;

/// <summary>
/// AI features (paid). STUBBED for now: endpoints exist, are gated, and return mock data.
/// Replace the stub bodies with Anthropic Claude calls (model "claude-opus-4-8") when un-stubbing.
/// </summary>
[Authorize]
[ApiController]
[Route("api/v1/ai")]
[EnableRateLimiting("ai")]
public sealed class AiController(
    IEntitlementService entitlements,
    ICurrentUser me,
    ILogger<AiController> logger) : ControllerBase
{
    private const string StubModel = "stub";

    [HttpPost("craft-section")]
    public async Task<ActionResult<CraftSectionResponse>> CraftSection(CraftSectionRequest req)
    {
        if (!await entitlements.CanUseAiAsync(me.UserId))
            return PaymentRequired("AI features require an active subscription or AI credits.");

        // TODO(claude): replace with an Anthropic Claude call (model "claude-opus-4-8").
        //   Build a prompt from req.Kind / req.CurrentText / req.JobDescription / req.Tone,
        //   call the LLM, and map the completion to DraftText. Spend the credit only after success.
        var draft = $"[STUB] Rewritten {req.Kind}: {req.CurrentText}".Trim();

        if (!await entitlements.TrySpendAiUseAsync(me.UserId))
            return PaymentRequired("No remaining AI credits.");

        logger.LogInformation("Served stubbed craft-section for user {UserId}", me.UserId);
        return Ok(new CraftSectionResponse(draft, StubModel, Stubbed: true));
    }

    [HttpPost("generate-from-jd")]
    public async Task<ActionResult<GenerateFromJdResponse>> GenerateFromJd(GenerateFromJdRequest req)
    {
        if (!await entitlements.CanUseAiAsync(me.UserId))
            return PaymentRequired("AI features require an active subscription or AI credits.");

        // TODO(claude): generate a tailored resume from the user's library + req.JobDescription
        //   via Anthropic Claude (model "claude-opus-4-8"). Spend the credit only after success.
        var markdown = $"# [STUB] Generated resume\n\nTailored to: {req.TargetRole ?? "the role"}\n";

        if (!await entitlements.TrySpendAiUseAsync(me.UserId))
            return PaymentRequired("No remaining AI credits.");

        logger.LogInformation("Served stubbed generate-from-jd for user {UserId}", me.UserId);
        return Ok(new GenerateFromJdResponse(markdown, new[] { "stub highlight" }, StubModel, Stubbed: true));
    }

    private ObjectResult PaymentRequired(string message) =>
        StatusCode(StatusCodes.Status402PaymentRequired, new { error = message });
}

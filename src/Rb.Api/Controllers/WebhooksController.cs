using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Rb.Core.Billing;

namespace Rb.Api.Controllers;

[ApiController]
[Route("api/v1/webhooks")]
public sealed class WebhooksController(
    IPaymentProvider provider,
    IOptions<MollieOptions> mollieOptions,
    ILogger<WebhooksController> logger) : ControllerBase
{
    private readonly string? _webhookSecret = mollieOptions.Value.WebhookSecret;

    /// <summary>Mollie posts the payment id here whenever a payment's status changes.</summary>
    [HttpPost("mollie/{secret?}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Mollie([FromRoute] string? secret, [FromForm] string id)
    {
        if (!IsSecretValid(secret))
        {
            logger.LogWarning("Rejected Mollie webhook with invalid path secret");
            return NotFound();
        }

        if (string.IsNullOrEmpty(id))
            return BadRequest();

        try
        {
            await provider.ProcessWebhookAsync(id, HttpContext.RequestAborted);
            return Ok();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing Mollie webhook for payment {PaymentId}", id);
            // 500 → Mollie retries; PaymentEvent status tracking keeps processing idempotent.
            return StatusCode(StatusCodes.Status500InternalServerError);
        }
    }

    private bool IsSecretValid(string? provided)
    {
        if (string.IsNullOrWhiteSpace(_webhookSecret)) return true; // no secret configured (dev)
        if (string.IsNullOrWhiteSpace(provided)) return false;
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(_webhookSecret),
            Encoding.UTF8.GetBytes(provided));
    }
}

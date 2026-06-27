using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Auth;
using Rb.Core.Ai;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/account")]
public sealed class AccountController(
    ResumeDbContext db,
    IPasswordHasher hasher,
    IUserAiKeyStore aiKeys,
    ICurrentUser me) : ControllerBase
{
    /// <summary>Update the display name (stored on the user's primary profile).</summary>
    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest req)
    {
        var fullName = req.FullName?.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
            return BadRequest(new { error = "Name is required." });

        // Display name = the user's first profile (profiles are a library type). Create one if missing.
        var profile = await db.Profiles
            .Where(p => p.UserId == me.UserId)
            .OrderBy(p => p.SortOrder)
            .FirstOrDefaultAsync();

        if (profile is null)
            db.Profiles.Add(new Profile { UserId = me.UserId, Label = "Default", FullName = fullName });
        else
            profile.FullName = fullName;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.NewPassword))
            return BadRequest(new { error = "New password is required." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == me.UserId);
        if (user is null) return NotFound();

        if (!hasher.Verify(req.CurrentPassword, user.PasswordHash))
            return BadRequest(new { error = "Current password is incorrect." });

        user.PasswordHash = hasher.Hash(req.NewPassword);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Store the caller's own Anthropic API key (BYOK), encrypted at rest.</summary>
    [HttpPut("ai-key")]
    public async Task<IActionResult> SetAiKey(SetAiKeyRequest req)
    {
        var key = req.ApiKey?.Trim();
        if (string.IsNullOrWhiteSpace(key) || !key.StartsWith("sk-ant-", StringComparison.Ordinal))
            return BadRequest(new { error = "Enter a valid Anthropic API key (it starts with \"sk-ant-\")." });

        await aiKeys.SetKeyAsync(me.UserId, key);
        return NoContent();
    }

    /// <summary>Remove the caller's stored Anthropic API key.</summary>
    [HttpDelete("ai-key")]
    public async Task<IActionResult> ClearAiKey()
    {
        await aiKeys.ClearKeyAsync(me.UserId);
        return NoContent();
    }
}

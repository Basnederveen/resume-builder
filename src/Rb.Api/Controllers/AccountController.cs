using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Auth;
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
}

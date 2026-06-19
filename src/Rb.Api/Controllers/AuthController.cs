using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Rb.Contracts.Auth;
using Rb.Core.Auth;
using Rb.Core.Billing;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(
    ResumeDbContext db,
    IPasswordHasher hasher,
    IJwtTokenService tokens,
    IEntitlementService entitlements,
    ICurrentUser currentUser,
    IOptions<BillingOptions> billingOptions) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { error = "Email and password are required." });

        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { error = "An account with that email already exists." });

        var user = new User
        {
            Email = email,
            PasswordHash = hasher.Hash(req.Password),
            AiCreditsBalance = billingOptions.Value.WelcomeCredits,
        };
        db.Users.Add(user);
        db.Profiles.Add(new Profile { UserId = user.Id, Label = "Default", FullName = req.FullName.Trim() });
        await db.SaveChangesAsync();

        return Ok(new AuthResponse(
            tokens.CreateToken(user),
            new UserDto(user.Id, user.Email, req.FullName.Trim(), await BillingFor(user.Id))));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null || !hasher.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { error = "Invalid email or password." });

        return Ok(new AuthResponse(
            tokens.CreateToken(user),
            new UserDto(user.Id, user.Email, await NameFor(user.Id), await BillingFor(user.Id))));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == currentUser.UserId);
        return user is null
            ? NotFound()
            : Ok(new UserDto(user.Id, user.Email, await NameFor(user.Id), await BillingFor(user.Id)));
    }

    private async Task<BillingInfo> BillingFor(Guid userId)
    {
        var s = await entitlements.GetStatusAsync(userId);
        return new BillingInfo(s.CreditsRemaining);
    }

    // Display name = the user's first profile's name (profiles are now a library type).
    private async Task<string> NameFor(Guid userId) =>
        await db.Profiles.Where(p => p.UserId == userId).OrderBy(p => p.SortOrder)
            .Select(p => p.FullName).FirstOrDefaultAsync() ?? string.Empty;
}

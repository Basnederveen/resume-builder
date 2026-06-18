using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Auth;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(
    ResumeDbContext db,
    IPasswordHasher hasher,
    IJwtTokenService tokens,
    ICurrentUser currentUser) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { error = "Email and password are required." });

        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { error = "An account with that email already exists." });

        var user = new User { Email = email, PasswordHash = hasher.Hash(req.Password) };
        user.Profile = new Profile { UserId = user.Id, FullName = req.FullName.Trim() };

        db.Users.Add(user);
        await db.SaveChangesAsync();

        return Ok(BuildResponse(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var user = await db.Users.Include(u => u.Profile).FirstOrDefaultAsync(u => u.Email == email);
        if (user is null || !hasher.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { error = "Invalid email or password." });

        return Ok(BuildResponse(user));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await db.Users.Include(u => u.Profile)
            .FirstOrDefaultAsync(u => u.Id == currentUser.UserId);
        return user is null ? NotFound() : Ok(ToDto(user));
    }

    private AuthResponse BuildResponse(User user) => new(tokens.CreateToken(user), ToDto(user));

    private static UserDto ToDto(User user) =>
        new(user.Id, user.Email, user.Profile?.FullName ?? string.Empty);
}

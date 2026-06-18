using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Rb.Api.Services.Admin;
using Rb.Contracts.Admin;

namespace Rb.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin/auth")]
public sealed class AdminAuthController(IAdminAuthService auth) : ControllerBase
{
    [HttpPost("login")]
    [EnableRateLimiting("admin-login")]
    public ActionResult<AdminLoginResponse> Login(AdminLoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(new { message = "Username and password are required." });

        var result = auth.ValidateCredentials(req.Username, req.Password);
        if (result is null)
            return Unauthorized(new { message = "Invalid credentials" });

        return Ok(new AdminLoginResponse(result.Token, result.ExpiresAt));
    }
}

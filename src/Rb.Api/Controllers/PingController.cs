using Microsoft.AspNetCore.Mvc;

namespace Rb.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public sealed class PingController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new { message = "pong", service = "ResumeBuilder.Api" });
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/profile")]
public sealed class ProfileController(ResumeDbContext db, ICurrentUser me) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ProfileDto>> Get()
    {
        var p = await db.Profiles.FirstOrDefaultAsync(x => x.UserId == me.UserId);
        return p is null ? NotFound() : Ok(ToDto(p));
    }

    [HttpPut]
    public async Task<ActionResult<ProfileDto>> Update(ProfileInput input)
    {
        var p = await db.Profiles.FirstOrDefaultAsync(x => x.UserId == me.UserId);
        if (p is null)
        {
            p = new Profile { UserId = me.UserId };
            db.Profiles.Add(p);
        }
        p.FullName = input.FullName.Trim();
        p.Headline = input.Headline;
        p.Email = input.Email;
        p.Phone = input.Phone;
        p.Location = input.Location;
        p.Website = input.Website;
        p.LinkedInUrl = input.LinkedInUrl;
        p.PhotoUrl = input.PhotoUrl;
        p.DateOfBirth = input.DateOfBirth;
        await db.SaveChangesAsync();
        return Ok(ToDto(p));
    }

    private static ProfileDto ToDto(Profile p) => new(
        p.FullName, p.Headline, p.Email, p.Phone, p.Location, p.Website, p.LinkedInUrl, p.PhotoUrl, p.DateOfBirth);
}

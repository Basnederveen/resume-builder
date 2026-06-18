using Microsoft.AspNetCore.Mvc;
using Rb.Contracts.Library;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api.Controllers;

[Route("api/v1/library/profiles")]
public sealed class ProfilesController(ResumeDbContext db, ICurrentUser me)
    : OwnedCrudController<Profile, ProfileDto, ProfileInput>(db, me)
{
    protected override ProfileDto ToDto(Profile p) =>
        new(p.Id, p.Label, p.FullName, p.Headline, p.Email, p.Phone, p.Location, p.Website,
            p.LinkedInUrl, p.PhotoUrl, p.DateOfBirth, p.SortOrder);

    protected override void Apply(ProfileInput i, Profile p)
    {
        p.Label = string.IsNullOrWhiteSpace(i.Label) ? "Default" : i.Label.Trim();
        p.FullName = i.FullName.Trim();
        p.Headline = i.Headline;
        p.Email = i.Email;
        p.Phone = i.Phone;
        p.Location = i.Location;
        p.Website = i.Website;
        p.LinkedInUrl = i.LinkedInUrl;
        p.PhotoUrl = i.PhotoUrl;
        p.DateOfBirth = i.DateOfBirth;
    }
}

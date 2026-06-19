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
            p.SocialLinks.Select(l => new SocialLinkDto(l.Platform, l.Url)).ToList(),
            p.PhotoUrl, p.DateOfBirth, p.SortOrder);

    protected override void Apply(ProfileInput i, Profile p)
    {
        p.Label = string.IsNullOrWhiteSpace(i.Label) ? "Default" : i.Label.Trim();
        p.FullName = i.FullName.Trim();
        p.Headline = i.Headline;
        p.Email = i.Email;
        p.Phone = i.Phone;
        p.Location = i.Location;
        p.Website = i.Website;
        // Rebuild the list: keep order, trim URLs, drop rows missing a platform or url.
        p.SocialLinks = (i.SocialLinks ?? Array.Empty<SocialLinkDto>())
            .Select(l => new SocialLink { Platform = l.Platform?.Trim().ToLowerInvariant() ?? "", Url = l.Url?.Trim() ?? "" })
            .Where(l => l.Platform.Length > 0 && l.Url.Length > 0)
            .ToList();
        p.PhotoUrl = i.PhotoUrl;
        p.DateOfBirth = i.DateOfBirth;
    }
}

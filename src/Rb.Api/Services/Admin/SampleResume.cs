using Rb.Contracts.Resume;

namespace Rb.Api.Services.Admin;

/// <summary>A representative <see cref="ResolvedResume"/> used to render template previews in the admin panel.</summary>
internal static class SampleResume
{
    public static ResolvedResume Build() => new(
        new ResolvedProfile(
            "Alex Doe", "Senior Software Engineer",
            "alex.doe@example.com", "+31 6 1234 5678", "Amsterdam, NL",
            "alexdoe.dev", Links(("linkedin", "linkedin.com/in/alexdoe"), ("github", "github.com/alexdoe")), null),
        "Pragmatic engineer with 8+ years building reliable web platforms and developer tooling.",
        new[]
        {
            new ResolvedExperience("Acme Corp", "Senior Software Engineer", "Amsterdam",
                "2021-03-01", null, new[]
                {
                    "Led the migration of a monolith to modular services, cutting deploy time by 70%.",
                    "Mentored four engineers and introduced a code-review rubric adopted team-wide.",
                }),
            new ResolvedExperience("Globex", "Software Engineer", "Remote",
                "2018-06-01", "2021-02-01", new[]
                {
                    "Built a billing pipeline processing €2M/month with zero reconciliation errors.",
                }),
        },
        new[]
        {
            new ResolvedProject("Resume Tailor", "Personal", "github.com/alexdoe/tailor",
                "2023-01-01", null, "An AI-assisted resume builder.",
                new[] { "Designed a reusable content-block model with many-to-many links." }),
        },
        new[]
        {
            new ResolvedEducation("Delft University of Technology", "BSc", "Computer Science",
                "2014-09-01", "2018-06-01", "Cum laude"),
        },
        new[]
        {
            new ResolvedSkill("C#", "Languages", null),
            new ResolvedSkill("TypeScript", "Languages", null),
            new ResolvedSkill("PostgreSQL", "Data", null),
            new ResolvedSkill("Docker", "Infra", null),
        });

    private static IReadOnlyList<ResolvedSocialLink> Links(params (string Platform, string Url)[] links) =>
        links.Select(l =>
        {
            var icon = Rb.Core.Resume.SocialIcons.Get(l.Platform);
            return new ResolvedSocialLink(l.Platform, icon.Label, l.Url, icon.IconSvg);
        }).ToList();
}

using Rb.Contracts.Resume;

namespace Rb.Core.Resume;

/// A realistic, fixed sample resume used to render style-preset previews. This lets the editor show
/// a complete-looking resume even for users with an empty library, and keeps previews stateless.
public static class SampleResume
{
    public static readonly ResolvedResume Resolved = new(
        Profile: new ResolvedProfile(
            FullName: "Jane Doe",
            Headline: "Senior Software Engineer",
            Email: "jane.doe@example.com",
            Phone: "+1 (555) 123-4567",
            Location: "Berlin, Germany",
            Website: "janedoe.dev",
            SocialLinks: new[]
            {
                Link("linkedin", "linkedin.com/in/janedoe"),
                Link("github", "github.com/janedoe"),
            },
            PhotoUrl: null),
        Summary: "Engineer with 8+ years building reliable web platforms and developer tooling. "
               + "I care about clear interfaces, fast feedback loops, and shipping work that lasts.",
        Experiences: new[]
        {
            new ResolvedExperience("Acme Corp", "Senior Software Engineer", "Berlin",
                "2021", null, new[]
                {
                    "Led migration of six services to .NET 8, cutting p95 latency by 40%.",
                    "Mentored three engineers; introduced the team's code-review playbook.",
                    "Owned the billing pipeline handling 2M+ events per day.",
                }),
            new ResolvedExperience("Globex", "Software Engineer", "Remote",
                "2018", "2021", new[]
                {
                    "Built the customer analytics dashboard used by 400+ enterprise accounts.",
                    "Reduced build times 65% by parallelizing the CI pipeline.",
                }),
        },
        Projects: new[]
        {
            new ResolvedProject("OpenSchema", "Personal", "github.com/janedoe/openschema",
                "2022", null, "A typed schema toolkit for TypeScript and C#.", new[]
                {
                    "1.2k GitHub stars; adopted by several mid-size teams.",
                }),
        },
        Education: new[]
        {
            new ResolvedEducation("TU Munich", "B.Sc.", "Computer Science", "2014", "2017",
                "Graduated with honors."),
        },
        Skills: new[]
        {
            new ResolvedSkill("React", "Frontend", null),
            new ResolvedSkill("TypeScript", "Frontend", null),
            new ResolvedSkill(".NET", "Backend", null),
            new ResolvedSkill("PostgreSQL", "Data", null),
            new ResolvedSkill("Azure", "Cloud", null),
            new ResolvedSkill("Docker", "DevOps", null),
            new ResolvedSkill("GraphQL", "Backend", null),
            new ResolvedSkill("Playwright", "Testing", null),
        });

    private static ResolvedSocialLink Link(string platform, string url)
    {
        var icon = SocialIcons.Get(platform);
        return new ResolvedSocialLink(platform, icon.Label, url, icon.IconSvg);
    }
}

using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Rb.Core.Auth;
using Rb.Core.Entities;
using Rb.Data;

namespace Rb.Api;

/// Development-only seed: fills a demo account ("Bas Nederveen") with real data extracted from the
/// old CV + the BAS repositories, so the app shows a full resume out of the box.
///
/// Upsert, not wipe: every row gets a deterministic Id, so re-running updates rows in place — it
/// never duplicates and never deletes rows you added. Only runs in Development (see Program.cs).
public static class DevDataSeeder
{
    public const string DemoEmail = "bas@example.com";
    public const string DemoPassword = "secret123";

    /// Stable Guid derived from a key, so the same seed entity keeps the same Id across runs.
    private static Guid Id(string key)
    {
        var hash = MD5.HashData(Encoding.UTF8.GetBytes("rb-seed:" + key));
        return new Guid(hash);
    }

    public static async Task SeedAsync(ResumeDbContext db, IPasswordHasher hasher, CancellationToken ct = default)
    {
        // ---- User (upsert by email) ----
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == DemoEmail, ct);
        if (user is null)
        {
            user = new User
            {
                Id = Id("user"),
                Email = DemoEmail,
                PasswordHash = hasher.Hash(DemoPassword),
                AiCreditsBalance = 3,
            };
            db.Users.Add(user);
        }
        var uid = user.Id;

        // ---- Profiles (now a library type; seed two so multi-profile is visible) ----
        var profile = new Profile
        {
            Id = Id("profile:professional"), UserId = uid, Label = "Professional", SortOrder = 0,
            FullName = "Bas Nederveen", Headline = "Mechanical Engineer & CAD Automation Developer",
            Email = "basnederveen@gmail.com", Phone = "+31 6 36 30 30 27", Location = "Rotterdam, NL",
            Website = "https://basautomationservices.com",
            SocialLinks =
            [
                new SocialLink { Platform = "linkedin", Url = "https://www.linkedin.com/in/bas-nederveen936638b7" },
                new SocialLink { Platform = "github", Url = "https://github.com/basnederveen" },
            ],
            DateOfBirth = new DateOnly(1993, 2, 20),
        };
        var profileFreelance = new Profile
        {
            Id = Id("profile:freelance"), UserId = uid, Label = "Freelance", SortOrder = 1,
            FullName = "Bas Nederveen", Headline = "Freelance CAD Automation Developer & Inventor Add-in Specialist",
            Email = "basnederveen@gmail.com", Phone = "+31 6 36 30 30 27", Location = "Rotterdam, NL",
            Website = "https://basautomationservices.com",
            SocialLinks =
            [
                new SocialLink { Platform = "linkedin", Url = "https://www.linkedin.com/in/bas-nederveen936638b7" },
                new SocialLink { Platform = "website", Url = "https://basautomationservices.com" },
            ],
            DateOfBirth = new DateOnly(1993, 2, 20),
        };

        var blocks = new List<ContentBlock>();
        var links = new List<BlockLink>();
        int blockOrder = 0, linkOrder = 0;
        // A bullet = a pool block + a link attaching it to an owner.
        void Bullet(string key, string text, ContentOwnerType ownerType, Guid ownerId)
        {
            blocks.Add(new ContentBlock
            {
                Id = Id("block:" + key), UserId = uid, Type = ContentBlockType.Bullet, Text = text, SortOrder = blockOrder++,
            });
            links.Add(new BlockLink
            {
                Id = Id("link:" + key), UserId = uid, BlockId = Id("block:" + key),
                OwnerType = ownerType, OwnerId = ownerId, SortOrder = linkOrder++,
            });
        }

        // ---- Summary (standalone pool block, no link) ----
        blocks.Add(new ContentBlock
        {
            Id = Id("block:summary"), UserId = uid, Type = ContentBlockType.Summary, SortOrder = blockOrder++,
            Text = "Mechanical engineer turned software developer with a passion for optimizing work " +
                   "processes through automation. Founder of Bas Automation Services, building Autodesk " +
                   "Inventor add-ins, full-stack web apps and 3D configurators. I work end-to-end, " +
                   "combining real design experience with solid software engineering.",
        });

        // ---- Experiences (with bullets) ----
        var experiences = new List<Experience>();
        int expOrder = 0;
        void Exp(string key, string company, string role, string? location, DateOnly? start, DateOnly? end,
            string? employmentType, params string[] bullets)
        {
            var e = new Experience
            {
                Id = Id("exp:" + key), UserId = uid, Company = company, Role = role, Location = location,
                StartDate = start, EndDate = end, EmploymentType = employmentType, SortOrder = expOrder++,
            };
            experiences.Add(e);
            for (var i = 0; i < bullets.Length; i++) Bullet($"exp:{key}:b{i}", bullets[i], ContentOwnerType.Experience, e.Id);
        }

        Exp("bas", "Bas Automation Services", "Founder & Developer", "Rotterdam",
            new DateOnly(2021, 1, 1), null, "Self-employed",
            "Founded and run a one-person software company building CAD automation tools; full-time since Oct 2022.",
            "Developed and published 8 Inventor add-ins on the Autodesk App Store (Copy Design, Property Editor Pro, Mate Origins, Frame Stiffener, Model Query and more).",
            "Built Quoter, a full-stack sheet-metal unfolding & quoting platform: .NET REST API, React front-end and a native C++/OpenCASCADE geometry engine.",
            "Built WebConfigurator, browser-based parametric 3D product configurators (Three.js + WASM) that update a model live with no CAD kernel at runtime.",
            "Delivered 15+ custom client projects: Inventor & AutoCAD add-ins, Autodesk APS (Forge) cloud automation, and web configurators.",
            "Engineered a shared C# core library, Azure DevOps build/release pipelines and the company website (Next.js + PHP) with a trial-licensing system.");

        Exp("vuyk", "Vuyk Engineering Rotterdam", "Engineer", "Rotterdam",
            new DateOnly(2021, 1, 1), new DateOnly(2022, 10, 1), null,
            "Key user of Solid Edge and PROFILE (PDM); developed add-ins and tools for Solid Edge.",
            "Created 3D models and calculations; responsible for various projects.");

        Exp("twd-dev", "Temporary Works Design", "Software Developer", "Rotterdam",
            new DateOnly(2020, 7, 1), new DateOnly(2021, 1, 1), null,
            "Set up the automation group together with the lead engineer; planned development of new tools.",
            "Guided and trained new employees in design and automation.");

        Exp("twd-senior", "Temporary Works Design", "Senior Designer", "Rotterdam",
            new DateOnly(2019, 2, 1), new DateOnly(2020, 7, 1), null,
            "Supervised designers, checked work and trained new colleagues.",
            "Developed add-ins for Inventor, Advance Steel, AutoCAD and Excel; created iLogic parts.",
            "Automated a seafastening project with ParaPy's KBE platform.",
            "Projects: scrubber retrofit, seafastening, monopile gripper, ballast water treatment, cable reel.");

        Exp("twd-designer", "Temporary Works Design", "Designer", "Rotterdam",
            new DateOnly(2017, 6, 1), new DateOnly(2019, 1, 1), null,
            "Created 3D models and calculations; responsible for cable pull-in and access platform design.",
            "Built scripts and add-ins for Inventor, AutoCAD, Plant3D and Navisworks.");

        Exp("damen", "Damen Shipyards Group", "Graduate Intern", "Gorinchem",
            new DateOnly(2016, 10, 1), new DateOnly(2017, 3, 1), "Internship",
            "Developed a remote-controlled ASD tug together with another intern.");

        Exp("ventil", "Ventil Test Equipment B.V.", "Engineering Intern", "Rijswijk",
            new DateOnly(2014, 9, 1), new DateOnly(2015, 2, 1), "Internship",
            "Developed a lifting tool for gas cylinders.");

        // ---- Projects (with bullets) ----
        var projects = new List<Project>();
        int projOrder = 0;
        void Proj(string key, string name, string? client, string? url, string? summary, params string[] bullets)
        {
            var p = new Project
            {
                Id = Id("proj:" + key), UserId = uid, Name = name, Client = client, Url = url,
                Summary = summary, SortOrder = projOrder++,
            };
            projects.Add(p);
            for (var i = 0; i < bullets.Length; i++) Bullet($"proj:{key}:b{i}", bullets[i], ContentOwnerType.Project, p.Id);
        }

        Proj("quoter", "Quoter", "Bas Automation Services", null,
            "Full-stack sheet-metal unfolding & instant-quote platform.",
            ".NET REST API + React front-end + native C++/OpenCASCADE geometry engine; TDD across C# and C++.");
        Proj("webconfig", "WebConfigurator", "Bas Automation Services", null,
            "Browser-based parametric 3D product configurators.",
            "Three.js + WASM (OCCT); GPU vertex deformation, zero CAD kernel at runtime.");
        Proj("appstore", "Autodesk App Store add-ins", "Bas Automation Services", "https://basautomationservices.com",
            "8 published Inventor productivity add-ins.",
            "C# / Inventor COM API; each a full product with UI, licensing, installer and CI/CD.");
        Proj("naaykens", "Naaykens configurator", "Naaykens", null,
            "APS-based web configurator for filter/pipe products.",
            "Laravel/PHP + React/TypeScript + Autodesk APS Design Automation; Three.js viewer.");
        Proj("perfotrede", "Perfotrede configurator", "Py-engineering", null,
            "Cloud automation & configurator for grating products.",
            ".NET + Node.js + Autodesk APS (Data Management + Design Automation).");

        // ---- Education ----
        var education = new List<Education>
        {
            new()
            {
                Id = Id("edu:hr"), UserId = uid, School = "Hogeschool Rotterdam",
                Degree = "Bachelor of Engineering (B.Eng.)", Field = "Mechanical Engineering (minor Mechatronics)",
                StartDate = new DateOnly(2013, 9, 1), EndDate = new DateOnly(2017, 3, 1),
                Notes = "Thesis: analysis of phase-induced vibrations in twin-engine ships.", SortOrder = 0,
            },
        };

        // ---- Skills ----
        var skills = new List<Skill>();
        int skillOrder = 0;
        void Skill(string name, string category)
            => skills.Add(new Skill { Id = Id("skill:" + name), UserId = uid, Name = name, Category = category, SortOrder = skillOrder++ });

        foreach (var s in new[] { "C# / .NET", "VB.NET", "TypeScript", "JavaScript", "Python", "C++", "PHP", "SQL" })
            Skill(s, "Languages");
        foreach (var s in new[] { "React", "Next.js", "Node.js", "Three.js", "Laravel", "EF Core" })
            Skill(s, "Frameworks");
        foreach (var s in new[] { "Inventor & iLogic API", "AutoCAD API", "Autodesk APS", "OpenCASCADE", "Solid Edge", "Plant3D", "Advance Steel", "Navisworks" })
            Skill(s, "CAD & Platforms");
        foreach (var s in new[] { "Git", "Azure DevOps", "Docker", "Visual Studio" })
            Skill(s, "Tooling");

        // ---- Tags ----
        var tags = new List<Tag>
        {
            new() { Id = Id("tag:dotnet"), UserId = uid, Name = "dotnet", SortOrder = 0 },
            new() { Id = Id("tag:cad"), UserId = uid, Name = "cad-automation", SortOrder = 1 },
            new() { Id = Id("tag:web"), UserId = uid, Name = "web", SortOrder = 2 },
        };

        await UpsertProfiles(db, new List<Profile> { profile, profileFreelance }, ct);
        await UpsertAll(db, db.Tags, tags, ct);
        await UpsertAll(db, db.Experiences, experiences, ct);
        await UpsertAll(db, db.Projects, projects, ct);
        await UpsertAll(db, db.Education, education, ct);
        await UpsertAll(db, db.Skills, skills, ct);
        await UpsertAll(db, db.ContentBlocks, blocks, ct);
        await UpsertAll(db, db.BlockLinks, links, ct);

        // Drop pre-refactor artifact profiles (no label) on the demo account.
        var strays = await db.Profiles.IgnoreQueryFilters()
            .Where(p => p.UserId == uid && p.Label == "").ToListAsync(ct);
        db.Profiles.RemoveRange(strays);

        // ---- Starter "Master CV" variant: created once (insert-if-missing) so user toggles survive reseeds.
        var variantId = Id("variant:master");
        var existingVariant = await db.ResumeVariants.IgnoreQueryFilters().FirstOrDefaultAsync(v => v.Id == variantId, ct);
        if (existingVariant is not null)
        {
            existingVariant.ProfileId ??= profile.Id;   // backfill profile on older seeded variants
        }
        else
        {
            var variant = new ResumeVariant
            {
                Id = variantId, UserId = uid, Name = "Master CV", TargetRole = "CAD Automation Developer",
                TemplateId = SystemTemplates.DefaultId, ProfileId = profile.Id, SortOrder = 0,
            };
            void AddItems<T>(IEnumerable<T> items, ResumeItemType type, Func<T, Guid> id, Func<T, int> order) where T : OwnedEntity
            {
                foreach (var it in items)
                    variant.Items.Add(new ResumeVariantItem { ItemType = type, ItemId = id(it), IsIncluded = true, SortOrder = order(it) });
            }
            AddItems(experiences, ResumeItemType.Experience, e => e.Id, e => e.SortOrder);
            AddItems(projects, ResumeItemType.Project, p => p.Id, p => p.SortOrder);
            AddItems(education, ResumeItemType.Education, e => e.Id, e => e.SortOrder);
            AddItems(skills, ResumeItemType.Skill, s => s.Id, s => s.SortOrder);
            AddItems(links, ResumeItemType.BulletLink, l => l.Id, l => l.SortOrder);
            AddItems(blocks.Where(b => b.Type == ContentBlockType.Summary).ToList(),
                ResumeItemType.Summary, b => b.Id, b => b.SortOrder);
            db.ResumeVariants.Add(variant);
        }

        await db.SaveChangesAsync(ct);
    }

    /// Adds new rows and updates existing ones (matched by Id), leaving everything else alone.
    private static async Task UpsertAll<T>(ResumeDbContext db, DbSet<T> set, List<T> desired, CancellationToken ct)
        where T : OwnedEntity
    {
        var ids = desired.Select(d => d.Id).ToList();
        var existing = await set.IgnoreQueryFilters().Where(x => ids.Contains(x.Id))
            .Select(x => x.Id).ToListAsync(ct);
        var existingSet = existing.ToHashSet();
        foreach (var d in desired)
        {
            if (existingSet.Contains(d.Id)) set.Update(d);
            else set.Add(d);
        }
    }

    /// Profiles carry a JSON-mapped owned collection (SocialLinks). EF can't Update() a *detached*
    /// graph that has one — the owned items' synthesized key is unknown — so upsert profiles tracked:
    /// load the existing row, overwrite its scalar values and reassign social links, or add when new.
    private static async Task UpsertProfiles(ResumeDbContext db, List<Profile> desired, CancellationToken ct)
    {
        foreach (var d in desired)
        {
            var tracked = await db.Profiles.IgnoreQueryFilters().FirstOrDefaultAsync(p => p.Id == d.Id, ct);
            if (tracked is null)
            {
                db.Profiles.Add(d);
                continue;
            }
            db.Entry(tracked).CurrentValues.SetValues(d);
            tracked.SocialLinks = d.SocialLinks;
        }
    }
}

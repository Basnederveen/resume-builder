using Rb.Core.Entities;

namespace Rb.Data;

/// Built-in, read-only templates seeded on startup by DbSeeder.
///
/// Every template is fully driven by CSS custom properties so a StylePreset's ThemeJson can
/// re-skin and re-arrange it without touching the HTML. Two conventions make that work:
///   • Content sections live inside a `.sections` flex column and are tagged `sec-{name}`, so
///     `--ord-{name}` reorders them and `--show-{name}` hides them.
///   • Every themed value uses `var(--key, fallback)` where the fallback equals the template's
///     native look — a preset with empty/old ThemeJson therefore renders exactly as before.
/// The shared <see cref="Frame"/> CSS carries the reset, page box, section order/visibility rules
/// and bullet styling common to all templates; each template appends its own skin.
public static class SystemTemplates
{
    public static readonly Guid DefaultId = new("11111111-1111-1111-1111-111111111111");
    public static readonly Guid ModernId = new("22222222-2222-2222-2222-222222222222");
    public static readonly Guid MinimalId = new("33333333-3333-3333-3333-333333333333");
    public static readonly Guid ExecutiveId = new("44444444-4444-4444-4444-444444444444");
    public static readonly Guid CreativeId = new("55555555-5555-5555-5555-555555555555");
    public static readonly Guid CompactId = new("66666666-6666-6666-6666-666666666666");
    public static readonly Guid SidebarRightId = new("77777777-7777-7777-7777-777777777777");

    /// All built-in templates, upserted on startup by DbSeeder.
    public static IReadOnlyList<ResumeTemplate> All() => new[]
    {
        Default(), Modern(), Minimal(), Executive(), Creative(), Compact(), SidebarRight(),
    };

    /// Ids of the code-managed built-ins the seeder re-upserts on every startup. Plain array so
    /// it translates to a SQL `IN (...)` when used inside an EF query. Keep in sync with All().
    public static readonly Guid[] BuiltInIds =
    {
        DefaultId, ModernId, MinimalId, ExecutiveId, CreativeId, CompactId, SidebarRightId,
    };

    /// True for a code-managed built-in template (read-only in the admin panel).
    public static bool IsBuiltIn(Guid id) => Array.IndexOf(BuiltInIds, id) >= 0;

    public static ResumeTemplate Default() => Make(DefaultId, "Classic Two-Column", TwoColumnHtml, DefaultCss);
    public static ResumeTemplate Modern() => Make(ModernId, "Modern Single-Column", SingleColumnHtml, ModernCss);
    public static ResumeTemplate Minimal() => Make(MinimalId, "Minimalist", SingleColumnHtml, MinimalCss);
    public static ResumeTemplate Executive() => Make(ExecutiveId, "Executive Serif", SingleColumnHtml, ExecutiveCss);
    public static ResumeTemplate Creative() => Make(CreativeId, "Creative Header", SingleColumnHtml, CreativeCss);
    public static ResumeTemplate Compact() => Make(CompactId, "Technical Compact", SingleColumnHtml, CompactCss);
    public static ResumeTemplate SidebarRight() => Make(SidebarRightId, "Two-Column (Right Sidebar)", TwoColumnHtml, DefaultCss + RightSidebarCss);

    private static ResumeTemplate Make(Guid id, string name, string html, string skin) => new()
    {
        Id = id,
        UserId = null,
        IsSystem = true,
        Name = name,
        Html = html,
        Css = Frame + "\n" + skin,
    };

    // ---- Shared HTML bodies -------------------------------------------------------------------

    // Two-column body (sidebar + main). Reorderable content sections live in `.sections`; the
    // sidebar (contact + skills) is fixed but `--show-skills`/`--show-photo` can hide its blocks.
    private const string TwoColumnHtml = """
        <div class="page">
          <aside class="sidebar">
            {% if Profile.PhotoUrl %}<img class="photo" src="{{ Profile.PhotoUrl }}" alt="">{% endif %}
            <div class="side-block">
              <div class="side-h">Contact</div>
              {% if Profile.Email %}<div class="side-item">{{ Profile.Email | escape }}</div>{% endif %}
              {% if Profile.Phone %}<div class="side-item">{{ Profile.Phone | escape }}</div>{% endif %}
              {% if Profile.Website %}<div class="side-item">{{ Profile.Website | escape }}</div>{% endif %}
              {% if Profile.Location %}<div class="side-item">{{ Profile.Location | escape }}</div>{% endif %}
              {% if Profile.SocialLinks.size > 0 %}<div class="socials">{% for l in Profile.SocialLinks %}<a class="social" href="{{ l.Url | escape }}"><span class="social-ic">{{ l.IconSvg }}</span><span class="social-tx">{{ l.Url | escape }}</span></a>{% endfor %}</div>{% endif %}
            </div>
            {% if Skills.size > 0 %}
            <div class="side-block side-skills">
              <div class="side-h">Skills</div>
              <div class="tags">{% for s in Skills %}<span class="tag">{{ s.Name | escape }}</span>{% endfor %}</div>
            </div>
            {% endif %}
          </aside>
          <main class="main">
            <div class="name">{{ Profile.FullName | escape }}</div>
            {% if Profile.Headline %}<div class="title">{{ Profile.Headline | escape }}</div>{% endif %}
            <div class="sections">
              {% if Summary %}
              <section class="section sec-summary"><div class="section-h">Profile</div>
                <p class="summary">{{ Summary | escape }}</p></section>
              {% endif %}

              {% if Experiences.size > 0 %}
              <section class="section sec-experience"><div class="section-h">Experience</div>
                {% for exp in Experiences %}
                <div class="job">
                  <div class="job-head">
                    <span class="job-role">{{ exp.Role | escape }} · <span class="job-co">{{ exp.Company | escape }}</span></span>
                    <span class="job-date">{{ exp.StartDate }}{% if exp.EndDate %} – {{ exp.EndDate }}{% else %} – present{% endif %}</span>
                  </div>
                  {% if exp.Bullets.size > 0 %}<ul>{% for b in exp.Bullets %}<li>{{ b | escape }}</li>{% endfor %}</ul>{% endif %}
                </div>
                {% endfor %}
              </section>
              {% endif %}

              {% if Projects.size > 0 %}
              <section class="section sec-projects"><div class="section-h">Projects</div>
                {% for p in Projects %}
                <div class="job">
                  <div class="job-head"><span class="job-role">{{ p.Name | escape }}{% if p.Client %} · <span class="job-co">{{ p.Client | escape }}</span>{% endif %}</span></div>
                  {% if p.Summary %}<div class="job-sum">{{ p.Summary | escape }}</div>{% endif %}
                  {% if p.Bullets.size > 0 %}<ul>{% for b in p.Bullets %}<li>{{ b | escape }}</li>{% endfor %}</ul>{% endif %}
                </div>
                {% endfor %}
              </section>
              {% endif %}

              {% if Education.size > 0 %}
              <section class="section sec-education"><div class="section-h">Education</div>
                {% for ed in Education %}
                <div class="edu">
                  <div class="edu-school">{{ ed.School | escape }}</div>
                  <div class="edu-deg">{{ ed.Degree | escape }}{% if ed.Field %} — {{ ed.Field | escape }}{% endif %}</div>
                  {% if ed.Notes %}<div class="edu-notes">{{ ed.Notes | escape }}</div>{% endif %}
                </div>
                {% endfor %}
              </section>
              {% endif %}
            </div>
          </main>
        </div>
        """;

    // Single-column body shared by Modern, Minimalist, Executive, Creative and Compact (each
    // brings its own skin). All content sections live in `.sections` for reorder/hide.
    private const string SingleColumnHtml = """
        <div class="doc">
          <header class="hdr">
            {% if Profile.PhotoUrl %}<img class="photo" src="{{ Profile.PhotoUrl }}" alt="">{% endif %}
            <h1>{{ Profile.FullName | escape }}</h1>
            {% if Profile.Headline %}<div class="role">{{ Profile.Headline | escape }}</div>{% endif %}
            <div class="contact">
              {% if Profile.Email %}<span>{{ Profile.Email | escape }}</span>{% endif %}
              {% if Profile.Phone %}<span>{{ Profile.Phone | escape }}</span>{% endif %}
              {% if Profile.Location %}<span>{{ Profile.Location | escape }}</span>{% endif %}
              {% if Profile.Website %}<span>{{ Profile.Website | escape }}</span>{% endif %}
              {% if Profile.SocialLinks.size > 0 %}{% for l in Profile.SocialLinks %}<a class="social" href="{{ l.Url | escape }}"><span class="social-ic">{{ l.IconSvg }}</span><span class="social-tx">{{ l.Url | escape }}</span></a>{% endfor %}{% endif %}
            </div>
          </header>

          <div class="sections">
            {% if Summary %}<section class="sec-summary"><p class="summary">{{ Summary | escape }}</p></section>{% endif %}

            {% if Experiences.size > 0 %}
            <section class="sec-experience"><h2>Experience</h2>
              {% for exp in Experiences %}
              <div class="item">
                <div class="row">
                  <span class="ttl">{{ exp.Role | escape }}, {{ exp.Company | escape }}</span>
                  <span class="date">{{ exp.StartDate }}{% if exp.EndDate %} – {{ exp.EndDate }}{% else %} – present{% endif %}</span>
                </div>
                {% if exp.Bullets.size > 0 %}<ul>{% for b in exp.Bullets %}<li>{{ b | escape }}</li>{% endfor %}</ul>{% endif %}
              </div>
              {% endfor %}
            </section>
            {% endif %}

            {% if Projects.size > 0 %}
            <section class="sec-projects"><h2>Projects</h2>
              {% for p in Projects %}
              <div class="item">
                <div class="row"><span class="ttl">{{ p.Name | escape }}{% if p.Client %} — {{ p.Client | escape }}{% endif %}</span></div>
                {% if p.Summary %}<div class="psum">{{ p.Summary | escape }}</div>{% endif %}
                {% if p.Bullets.size > 0 %}<ul>{% for b in p.Bullets %}<li>{{ b | escape }}</li>{% endfor %}</ul>{% endif %}
              </div>
              {% endfor %}
            </section>
            {% endif %}

            {% if Skills.size > 0 %}
            <section class="sec-skills"><h2>Skills</h2>
              <div class="chips">{% for s in Skills %}<span class="chip">{{ s.Name | escape }}</span>{% endfor %}</div>
            </section>
            {% endif %}

            {% if Education.size > 0 %}
            <section class="sec-education"><h2>Education</h2>
              {% for ed in Education %}
              <div class="item">
                <div class="row">
                  <span class="ttl">{{ ed.School | escape }}</span>
                  <span class="date">{{ ed.StartDate }}{% if ed.EndDate %} – {{ ed.EndDate }}{% endif %}</span>
                </div>
                <div class="psum">{{ ed.Degree | escape }}{% if ed.Field %} — {{ ed.Field | escape }}{% endif %}</div>
                {% if ed.Notes %}<div class="note">{{ ed.Notes | escape }}</div>{% endif %}
              </div>
              {% endfor %}
            </section>
            {% endif %}
          </div>
        </div>
        """;

    // ---- Shared frame CSS (prepended to every template) ---------------------------------------

    // Reset, page box, section ordering/visibility and bullet styling shared by all templates.
    // Section fallbacks follow natural document order (summary→experience→projects→skills→education);
    // a gap in a template that lacks one section in its flow (e.g. two-column skills) is harmless.
    private const string Frame = """
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @page { size: A4; margin: 0; }
        .sections { display: flex; flex-direction: column; }
        .sec-summary    { order: var(--ord-summary, 1);    display: var(--show-summary, block); }
        .sec-experience { order: var(--ord-experience, 2); display: var(--show-experience, block); }
        .sec-projects   { order: var(--ord-projects, 3);   display: var(--show-projects, block); }
        .sec-skills     { order: var(--ord-skills, 4);     display: var(--show-skills, block); }
        .sec-education  { order: var(--ord-education, 5);  display: var(--show-education, block); }
        .job, .item, .edu { break-inside: avoid; }
        ul { list-style: none; }
        li { position: relative; padding-left: 3.5mm; }
        li::before { content: var(--bullet-glyph, "•"); position: absolute; left: 0; color: var(--muted-color, #8a93a0); }
        .social { display: inline-flex; align-items: center; gap: 1.2mm; color: inherit; text-decoration: none; }
        .social-ic { display: var(--social-icon-display, inline-flex); align-items: center; flex: none; }
        .social-tx { display: var(--social-text-display, inline); }
        .social-svg { width: 3.4mm; height: 3.4mm; display: block; }
        """;

    // ---- Template skins -----------------------------------------------------------------------

    private const string DefaultCss = """
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: var(--text-color, #1f2933);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
                zoom: var(--font-scale, 1);
                display: grid; grid-template-columns: var(--page-cols, 64mm 1fr); }
        .sidebar { background: var(--sidebar-bg, #1f2933); color: var(--sidebar-tx, #cdd6dd); padding: 13mm 8mm;
                   order: var(--sidebar-ord, 0); }
        .photo { display: var(--show-photo, block); width: 36mm; height: 36mm; border-radius: 50%; object-fit: cover; margin: 0 auto 7mm; }
        .side-block { margin-bottom: 6mm; }
        .side-skills { display: var(--show-skills, block); }
        .side-h { color: #fff; font-size: 11pt; font-weight: 600; text-transform: uppercase; letter-spacing: .05em;
                  border-bottom: 1px solid rgba(255,255,255,.18); padding-bottom: 1.2mm; margin-bottom: 2.5mm; }
        .side-item { font-size: 9.3pt; line-height: 1.5; margin-bottom: .8mm; word-break: break-word; }
        .socials { margin-top: 1.2mm; display: flex; flex-direction: column; gap: 1mm; }
        .social { display: flex; gap: 1.6mm; font-size: 9.3pt; line-height: 1.4; word-break: break-all; }
        .social-svg { width: 3.6mm; height: 3.6mm; }
        .tags { display: flex; flex-wrap: wrap; gap: 1.4mm; }
        .tag { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
               border-radius: 3px; padding: .8mm 1.8mm; font-size: 8.3pt; }
        .main { padding: var(--page-margin, 13mm) 11mm; order: var(--main-ord, 1); }
        .name { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                font-size: 25pt; font-weight: 700; line-height: 1.05; }
        .title { font-size: 12pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: 1mm; }
        .section { margin-top: var(--section-gap, 6mm); }
        .section-h { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                     font-size: 12.5pt; font-weight: var(--heading-weight, 700); color: var(--accent-dk, #1d4d57);
                     text-transform: var(--heading-transform, uppercase); letter-spacing: var(--heading-spacing, .05em);
                     border-bottom: var(--heading-rule, 2px) solid var(--accent, #2f7d8c);
                     padding-bottom: 1.2mm; margin-bottom: 3mm; }
        .summary { font-size: 9.8pt; line-height: var(--line-height, 1.55); color: #3a4753; }
        .job { margin-bottom: 4mm; }
        .job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .job-role { font-size: 10.5pt; font-weight: 700; }
        .job-co { color: var(--accent, #2f7d8c); font-weight: 600; }
        .job-date { font-size: 8.8pt; color: var(--muted-color, #6b7682); white-space: nowrap; }
        .job-sum { font-size: 9.3pt; color: #3a4753; margin-top: 1mm; }
        .job ul { margin: 1.5mm 0 0 4.5mm; }
        .job li { font-size: 9.3pt; line-height: var(--line-height, 1.45); color: #3a4753; margin-bottom: .7mm; }
        .edu { margin-bottom: 2.5mm; }
        .edu-school { font-size: 10.3pt; font-weight: 700; }
        .edu-deg { font-size: 9.3pt; color: #3a4753; }
        .edu-notes { font-size: 8.8pt; color: var(--muted-color, #6b7682); }
        """;

    // Appended after DefaultCss for the right-sidebar variant: flip columns + child order.
    private const string RightSidebarCss = """
        .page { grid-template-columns: var(--page-cols, 1fr 64mm); }
        .sidebar { order: var(--sidebar-ord, 1); }
        .main { order: var(--main-ord, 0); }
        """;

    private const string ModernCss = """
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: var(--text-color, #1f2933);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 18mm) 20mm; }
        .hdr { border-bottom: 3px solid var(--accent, #2f7d8c); padding-bottom: 4mm; margin-bottom: 5mm;
               text-align: var(--header-align, left); }
        .photo { display: var(--show-photo, none); width: 28mm; height: 28mm; border-radius: 50%; object-fit: cover; margin: 0 0 3mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 26pt; font-weight: 800; letter-spacing: -.01em; }
        .role { font-size: 12.5pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: 1mm; }
        .contact { margin-top: 2.5mm; font-size: 9pt; color: var(--muted-color, #52606d); display: flex; flex-wrap: wrap; gap: 4mm;
                   justify-content: var(--header-justify, flex-start); }
        .summary { font-size: 10pt; line-height: var(--line-height, 1.55); color: #3a4753; }
        section { margin-bottom: var(--section-gap, 5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 11.5pt; font-weight: var(--heading-weight, 700); text-transform: var(--heading-transform, uppercase);
             letter-spacing: var(--heading-spacing, .08em); color: var(--accent-dk, #1d4d57); margin-bottom: 2.5mm; }
        .item { margin-bottom: 3.5mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 10.5pt; font-weight: 700; }
        .date { font-size: 8.8pt; color: var(--muted-color, #6b7682); white-space: nowrap; }
        .psum { font-size: 9.3pt; color: #3a4753; margin-top: .5mm; }
        .note { font-size: 8.8pt; color: var(--muted-color, #6b7682); margin-top: .5mm; }
        ul { margin: 1.5mm 0 0 5mm; }
        li { font-size: 9.4pt; line-height: var(--line-height, 1.45); color: #3a4753; margin-bottom: .7mm; }
        .chips { display: flex; flex-wrap: wrap; gap: 1.6mm; }
        .chip { background: var(--accent, #2f7d8c); color: #fff; border-radius: 4px; padding: 1mm 2.4mm; font-size: 8.6pt; }
        """;

    private const string MinimalCss = """
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: var(--text-color, #222);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 20mm) 22mm; }
        .hdr { text-align: var(--header-align, center); margin-bottom: 6mm; }
        .photo { display: var(--show-photo, none); width: 26mm; height: 26mm; border-radius: 50%; object-fit: cover; margin: 0 auto 3mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 22pt; font-weight: 600; letter-spacing: .02em; }
        .role { font-size: 11pt; color: #555; margin-top: 1mm; }
        .contact { margin-top: 2mm; font-size: 8.6pt; color: var(--muted-color, #777); display: flex;
                   justify-content: var(--header-justify, center); flex-wrap: wrap; gap: 3mm; }
        .summary { font-size: 9.8pt; line-height: var(--line-height, 1.6); color: #333; text-align: center; margin: 0 auto; max-width: 150mm; }
        section { margin-bottom: var(--section-gap, 5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 10pt; font-weight: var(--heading-weight, 700); text-transform: var(--heading-transform, uppercase);
             letter-spacing: var(--heading-spacing, .14em); color: #111;
             border-bottom: var(--heading-rule, 1px) solid #ddd; padding-bottom: 1mm; margin-bottom: 2.5mm; }
        .item { margin-bottom: 3mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 10pt; font-weight: 600; }
        .date { font-size: 8.6pt; color: var(--muted-color, #888); white-space: nowrap; }
        .psum { font-size: 9.2pt; color: #444; margin-top: .4mm; }
        .note { font-size: 8.6pt; color: var(--muted-color, #888); margin-top: .4mm; }
        ul { margin: 1.2mm 0 0 5mm; }
        li { font-size: 9.2pt; line-height: var(--line-height, 1.5); color: #333; margin-bottom: .6mm; padding-left: 3mm; }
        li::before { content: var(--bullet-glyph, "–"); color: var(--muted-color, #999); }
        .chips { font-size: 9.2pt; color: #333; }
        .chip:not(:last-child)::after { content: " · "; color: #aaa; }
        """;

    private const string ExecutiveCss = """
        body { font-family: var(--font-body, Georgia, "Times New Roman", serif); color: var(--text-color, #2b2b2b);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 20mm) 22mm; }
        .hdr { text-align: var(--header-align, left); border-bottom: 1.5pt solid var(--accent-dk, #1d4d57);
               padding-bottom: 4mm; margin-bottom: 5mm; }
        .photo { display: var(--show-photo, none); width: 30mm; height: 30mm; border-radius: 2mm; object-fit: cover; margin: 0 0 3mm; }
        .hdr h1 { font-family: var(--font-heading, Georgia, "Times New Roman", serif);
                  font-size: 27pt; font-weight: 700; letter-spacing: .01em; }
        .role { font-size: 12.5pt; color: var(--accent-dk, #1d4d57); font-weight: 700; font-style: italic; margin-top: 1mm; }
        .contact { margin-top: 2.5mm; font-size: 9pt; color: var(--muted-color, #555); display: flex; flex-wrap: wrap; gap: 4mm;
                   justify-content: var(--header-justify, flex-start); }
        .summary { font-size: 10.5pt; line-height: var(--line-height, 1.6); color: #2b2b2b; font-style: italic; }
        section { margin-bottom: var(--section-gap, 5.5mm); }
        h2 { font-family: var(--font-heading, Georgia, "Times New Roman", serif);
             font-size: 12pt; font-weight: var(--heading-weight, 700); text-transform: var(--heading-transform, uppercase);
             letter-spacing: var(--heading-spacing, .12em); color: var(--accent-dk, #1d4d57);
             border-bottom: var(--heading-rule, 1px) solid #d8d8d8; padding-bottom: 1.2mm; margin-bottom: 2.8mm; }
        .item { margin-bottom: 3.5mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 11pt; font-weight: 700; }
        .date { font-size: 9pt; color: var(--muted-color, #777); white-space: nowrap; font-style: italic; }
        .psum { font-size: 9.6pt; color: #3a3a3a; margin-top: .5mm; }
        .note { font-size: 9pt; color: var(--muted-color, #777); margin-top: .5mm; }
        ul { margin: 1.5mm 0 0 5mm; }
        li { font-size: 9.8pt; line-height: var(--line-height, 1.5); color: #3a3a3a; margin-bottom: .8mm; }
        .chips { display: flex; flex-wrap: wrap; gap: 2mm; }
        .chip { font-size: 9.2pt; color: #3a3a3a; }
        .chip:not(:last-child)::after { content: " · "; color: #aaa; }
        """;

    private const string CreativeCss = """
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: var(--text-color, #1f2933);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff; zoom: var(--font-scale, 1); }
        .hdr { background: var(--accent, #2f7d8c); color: #fff; padding: 14mm var(--page-margin, 18mm) 9mm;
               text-align: var(--header-align, left); }
        .photo { display: var(--show-photo, none); width: 30mm; height: 30mm; border-radius: 50%; object-fit: cover;
                 border: 2px solid rgba(255,255,255,.6); margin: 0 0 3mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 28pt; font-weight: 800; letter-spacing: -.01em; color: #fff; }
        .role { font-size: 13pt; font-weight: 600; margin-top: 1mm; color: rgba(255,255,255,.92); }
        .contact { margin-top: 3mm; font-size: 9pt; color: rgba(255,255,255,.9); display: flex; flex-wrap: wrap; gap: 4mm;
                   justify-content: var(--header-justify, flex-start); }
        .sections { padding: 8mm var(--page-margin, 18mm) var(--page-margin, 18mm); }
        .summary { font-size: 10pt; line-height: var(--line-height, 1.55); color: #3a4753; }
        section { margin-bottom: var(--section-gap, 5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 12pt; font-weight: var(--heading-weight, 700); text-transform: var(--heading-transform, uppercase);
             letter-spacing: var(--heading-spacing, .06em); color: var(--accent, #2f7d8c);
             border-bottom: var(--heading-rule, 2px) solid var(--accent, #2f7d8c); padding-bottom: 1mm; margin-bottom: 2.8mm; }
        .item { margin-bottom: 3.5mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 10.5pt; font-weight: 700; }
        .date { font-size: 8.8pt; color: var(--muted-color, #6b7682); white-space: nowrap; }
        .psum { font-size: 9.3pt; color: #3a4753; margin-top: .5mm; }
        .note { font-size: 8.8pt; color: var(--muted-color, #6b7682); margin-top: .5mm; }
        ul { margin: 1.5mm 0 0 5mm; }
        li { font-size: 9.4pt; line-height: var(--line-height, 1.45); color: #3a4753; margin-bottom: .7mm; }
        li::before { color: var(--accent, #2f7d8c); }
        .chips { display: flex; flex-wrap: wrap; gap: 1.6mm; }
        .chip { background: var(--accent, #2f7d8c); color: #fff; border-radius: 10px; padding: 1mm 3mm; font-size: 8.6pt; }
        """;

    private const string CompactCss = """
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: var(--text-color, #1f2933);
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 12mm) 14mm; }
        .hdr { border-bottom: 2px solid var(--accent, #2f7d8c); padding-bottom: 2.5mm; margin-bottom: 3.5mm;
               text-align: var(--header-align, left); }
        .photo { display: var(--show-photo, none); width: 22mm; height: 22mm; border-radius: 50%; object-fit: cover; margin: 0 0 2mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 21pt; font-weight: 700; letter-spacing: -.01em; }
        .role { font-size: 11pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: .5mm; }
        .contact { margin-top: 1.5mm; font-size: 8.4pt; color: var(--muted-color, #52606d); display: flex; flex-wrap: wrap; gap: 3mm;
                   justify-content: var(--header-justify, flex-start); }
        .summary { font-size: 9pt; line-height: var(--line-height, 1.4); color: #3a4753; }
        section { margin-bottom: var(--section-gap, 3.5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 10pt; font-weight: var(--heading-weight, 700); text-transform: var(--heading-transform, uppercase);
             letter-spacing: var(--heading-spacing, .06em); color: var(--accent-dk, #1d4d57);
             border-bottom: var(--heading-rule, 1px) solid #e0e0e0; padding-bottom: .8mm; margin-bottom: 1.8mm; }
        .item { margin-bottom: 2.2mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
        .ttl { font-size: 9.6pt; font-weight: 700; }
        .date { font-size: 8pt; color: var(--muted-color, #6b7682); white-space: nowrap; }
        .psum { font-size: 8.6pt; color: #3a4753; margin-top: .3mm; }
        .note { font-size: 8pt; color: var(--muted-color, #6b7682); margin-top: .3mm; }
        ul { margin: 1mm 0 0 4.5mm; }
        li { font-size: 8.6pt; line-height: var(--line-height, 1.35); color: #3a4753; margin-bottom: .4mm; }
        .chips { display: grid; grid-template-columns: 1fr 1fr; gap: .8mm 4mm; }
        .chip { font-size: 8.4pt; color: #3a4753; padding-left: 3mm; position: relative; }
        .chip::before { content: "▪"; position: absolute; left: 0; color: var(--accent, #2f7d8c); }
        """;
}

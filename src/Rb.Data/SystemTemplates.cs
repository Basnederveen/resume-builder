using Rb.Core.Entities;

namespace Rb.Data;

/// Built-in, read-only templates seeded on startup. The default one ports the two-column CV design.
public static class SystemTemplates
{
    public static readonly Guid DefaultId = new("11111111-1111-1111-1111-111111111111");
    public static readonly Guid ModernId = new("22222222-2222-2222-2222-222222222222");
    public static readonly Guid MinimalId = new("33333333-3333-3333-3333-333333333333");

    /// All built-in templates, upserted on startup by DbSeeder.
    public static IReadOnlyList<ResumeTemplate> All() => new[] { Default(), Modern(), Minimal() };

    public static ResumeTemplate Default() => new()
    {
        Id = DefaultId,
        UserId = null,
        IsSystem = true,
        Name = "Classic Two-Column",
        Html = DefaultHtml,
        Css = DefaultCss,
    };

    public static ResumeTemplate Modern() => new()
    {
        Id = ModernId,
        UserId = null,
        IsSystem = true,
        Name = "Modern Single-Column",
        Html = SingleColumnHtml,
        Css = ModernCss,
    };

    public static ResumeTemplate Minimal() => new()
    {
        Id = MinimalId,
        UserId = null,
        IsSystem = true,
        Name = "Minimalist",
        Html = SingleColumnHtml,
        Css = MinimalCss,
    };

    private const string DefaultHtml = """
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
            <div class="side-block">
              <div class="side-h">Skills</div>
              <div class="tags">{% for s in Skills %}<span class="tag">{{ s.Name | escape }}</span>{% endfor %}</div>
            </div>
            {% endif %}
          </aside>
          <main class="main">
            <div class="name">{{ Profile.FullName | escape }}</div>
            {% if Profile.Headline %}<div class="title">{{ Profile.Headline | escape }}</div>{% endif %}

            {% if Summary %}
            <section class="section"><div class="section-h">Profile</div>
              <p class="summary">{{ Summary | escape }}</p></section>
            {% endif %}

            {% if Experiences.size > 0 %}
            <section class="section"><div class="section-h">Experience</div>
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
            <section class="section"><div class="section-h">Projects</div>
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
            <section class="section"><div class="section-h">Education</div>
              {% for ed in Education %}
              <div class="edu">
                <div class="edu-school">{{ ed.School | escape }}</div>
                <div class="edu-deg">{{ ed.Degree | escape }}{% if ed.Field %} — {{ ed.Field | escape }}{% endif %}</div>
                {% if ed.Notes %}<div class="edu-notes">{{ ed.Notes | escape }}</div>{% endif %}
              </div>
              {% endfor %}
            </section>
            {% endif %}
          </main>
        </div>
        """;

    private const string DefaultCss = """
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: #1f2933;
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
                zoom: var(--font-scale, 1);
                display: grid; grid-template-columns: 64mm 1fr; }
        .sidebar { background: var(--sidebar-bg, #1f2933); color: var(--sidebar-tx, #cdd6dd); padding: 13mm 8mm; }
        .photo { width: 36mm; height: 36mm; border-radius: 50%; object-fit: cover; display: block; margin: 0 auto 7mm; }
        .side-block { margin-bottom: 6mm; }
        .side-h { color: #fff; font-size: 11pt; font-weight: 600; text-transform: uppercase; letter-spacing: .05em;
                  border-bottom: 1px solid rgba(255,255,255,.18); padding-bottom: 1.2mm; margin-bottom: 2.5mm; }
        .side-item { font-size: 9.3pt; line-height: 1.5; margin-bottom: .8mm; word-break: break-word; }
        .socials { margin-top: 1.2mm; display: flex; flex-direction: column; gap: 1mm; }
        .social { display: flex; align-items: center; gap: 1.6mm; color: inherit; text-decoration: none;
                  font-size: 9.3pt; line-height: 1.4; word-break: break-all; }
        .social-ic { display: var(--social-icon-display, inline-flex); align-items: center; flex: none; }
        .social-tx { display: var(--social-text-display, inline); }
        .social-svg { width: 3.6mm; height: 3.6mm; display: block; }
        .tags { display: flex; flex-wrap: wrap; gap: 1.4mm; }
        .tag { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
               border-radius: 3px; padding: .8mm 1.8mm; font-size: 8.3pt; }
        .main { padding: var(--page-margin, 13mm) 11mm; }
        .name { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                font-size: 25pt; font-weight: 700; line-height: 1.05; }
        .title { font-size: 12pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: 1mm; }
        .section { margin-top: var(--section-gap, 6mm); }
        .section-h { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                     font-size: 12.5pt; font-weight: 700; color: var(--accent-dk, #1d4d57); text-transform: uppercase;
                     letter-spacing: .05em; border-bottom: 2px solid var(--accent, #2f7d8c);
                     padding-bottom: 1.2mm; margin-bottom: 3mm; }
        .summary { font-size: 9.8pt; line-height: var(--line-height, 1.55); color: #3a4753; }
        .job { margin-bottom: 4mm; }
        .job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .job-role { font-size: 10.5pt; font-weight: 700; }
        .job-co { color: var(--accent, #2f7d8c); font-weight: 600; }
        .job-date { font-size: 8.8pt; color: #6b7682; white-space: nowrap; }
        .job-sum { font-size: 9.3pt; color: #3a4753; margin-top: 1mm; }
        .job ul { margin: 1.5mm 0 0 4.5mm; }
        .job li { font-size: 9.3pt; line-height: var(--line-height, 1.45); color: #3a4753; margin-bottom: .7mm; }
        .edu { margin-bottom: 2.5mm; }
        .edu-school { font-size: 10.3pt; font-weight: 700; }
        .edu-deg { font-size: 9.3pt; color: #3a4753; }
        .edu-notes { font-size: 8.8pt; color: #6b7682; }
        @page { size: A4; margin: 0; }
        """;

    // Shared single-column body used by the Modern and Minimalist templates (different CSS).
    private const string SingleColumnHtml = """
        <div class="doc">
          <header class="hdr">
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

          {% if Summary %}<p class="summary">{{ Summary | escape }}</p>{% endif %}

          {% if Experiences.size > 0 %}
          <section><h2>Experience</h2>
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
          <section><h2>Projects</h2>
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
          <section><h2>Skills</h2>
            <div class="chips">{% for s in Skills %}<span class="chip">{{ s.Name | escape }}</span>{% endfor %}</div>
          </section>
          {% endif %}

          {% if Education.size > 0 %}
          <section><h2>Education</h2>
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
        """;

    private const string ModernCss = """
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: #1f2933;
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 18mm) 20mm; }
        .hdr { border-bottom: 3px solid var(--accent, #2f7d8c); padding-bottom: 4mm; margin-bottom: 5mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 26pt; font-weight: 800; letter-spacing: -.01em; }
        .role { font-size: 12.5pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: 1mm; }
        .contact { margin-top: 2.5mm; font-size: 9pt; color: #52606d; display: flex; flex-wrap: wrap; gap: 4mm; }
        .social { display: inline-flex; align-items: center; gap: 1.2mm; color: inherit; text-decoration: none; }
        .social-ic { display: var(--social-icon-display, inline-flex); align-items: center; }
        .social-tx { display: var(--social-text-display, inline); }
        .social-svg { width: 3.4mm; height: 3.4mm; display: block; }
        .summary { font-size: 10pt; line-height: var(--line-height, 1.55); color: #3a4753; margin-bottom: 5mm; }
        section { margin-bottom: var(--section-gap, 5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 11.5pt; text-transform: uppercase; letter-spacing: .08em; color: var(--accent-dk, #1d4d57);
             margin-bottom: 2.5mm; }
        .item { margin-bottom: 3.5mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 10.5pt; font-weight: 700; }
        .date { font-size: 8.8pt; color: #6b7682; white-space: nowrap; }
        .psum { font-size: 9.3pt; color: #3a4753; margin-top: .5mm; }
        .note { font-size: 8.8pt; color: #6b7682; margin-top: .5mm; }
        ul { margin: 1.5mm 0 0 5mm; }
        li { font-size: 9.4pt; line-height: var(--line-height, 1.45); color: #3a4753; margin-bottom: .7mm; }
        .chips { display: flex; flex-wrap: wrap; gap: 1.6mm; }
        .chip { background: var(--accent, #2f7d8c); color: #fff; border-radius: 4px; padding: 1mm 2.4mm; font-size: 8.6pt; }
        @page { size: A4; margin: 0; }
        """;

    private const string MinimalCss = """
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--font-body, "Inter","Segoe UI",system-ui,sans-serif); color: #222;
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .doc { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
               zoom: var(--font-scale, 1); padding: var(--page-margin, 20mm) 22mm; }
        .hdr { text-align: center; margin-bottom: 6mm; }
        .hdr h1 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
                  font-size: 22pt; font-weight: 600; letter-spacing: .02em; }
        .role { font-size: 11pt; color: #555; margin-top: 1mm; }
        .contact { margin-top: 2mm; font-size: 8.6pt; color: #777; display: flex; justify-content: center; flex-wrap: wrap; gap: 3mm; }
        .social { display: inline-flex; align-items: center; gap: 1mm; color: inherit; text-decoration: none; }
        .social-ic { display: var(--social-icon-display, inline-flex); align-items: center; }
        .social-tx { display: var(--social-text-display, inline); }
        .social-svg { width: 3mm; height: 3mm; display: block; }
        .summary { font-size: 9.8pt; line-height: var(--line-height, 1.6); color: #333; text-align: center; margin: 0 auto 6mm; max-width: 150mm; }
        section { margin-bottom: var(--section-gap, 5mm); }
        h2 { font-family: var(--font-heading, "Inter","Segoe UI",system-ui,sans-serif);
             font-size: 10pt; text-transform: uppercase; letter-spacing: .14em; color: #111;
             border-bottom: 1px solid #ddd; padding-bottom: 1mm; margin-bottom: 2.5mm; }
        .item { margin-bottom: 3mm; }
        .row { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .ttl { font-size: 10pt; font-weight: 600; }
        .date { font-size: 8.6pt; color: #888; white-space: nowrap; }
        .psum { font-size: 9.2pt; color: #444; margin-top: .4mm; }
        .note { font-size: 8.6pt; color: #888; margin-top: .4mm; }
        ul { margin: 1.2mm 0 0 5mm; list-style: none; }
        li { font-size: 9.2pt; line-height: var(--line-height, 1.5); color: #333; margin-bottom: .6mm; padding-left: 3mm; position: relative; }
        li::before { content: "–"; position: absolute; left: 0; color: #999; }
        .chips { font-size: 9.2pt; color: #333; }
        .chip:not(:last-child)::after { content: " · "; color: #aaa; }
        @page { size: A4; margin: 0; }
        """;
}

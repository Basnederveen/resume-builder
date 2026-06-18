using Rb.Core.Entities;

namespace Rb.Data;

/// Built-in, read-only templates seeded on startup. The default one ports the two-column CV design.
public static class SystemTemplates
{
    public static readonly Guid DefaultId = new("11111111-1111-1111-1111-111111111111");

    public static ResumeTemplate Default() => new()
    {
        Id = DefaultId,
        UserId = null,
        IsSystem = true,
        Name = "Classic Two-Column",
        Html = DefaultHtml,
        Css = DefaultCss,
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
              {% if Profile.LinkedInUrl %}<div class="side-item">{{ Profile.LinkedInUrl | escape }}</div>{% endif %}
              {% if Profile.Location %}<div class="side-item">{{ Profile.Location | escape }}</div>{% endif %}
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
        body { font-family: "Inter","Segoe UI",system-ui,sans-serif; color: #1f2933;
               -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff;
                display: grid; grid-template-columns: 64mm 1fr; }
        .sidebar { background: var(--sidebar-bg, #1f2933); color: var(--sidebar-tx, #cdd6dd); padding: 13mm 8mm; }
        .photo { width: 36mm; height: 36mm; border-radius: 50%; object-fit: cover; display: block; margin: 0 auto 7mm; }
        .side-block { margin-bottom: 6mm; }
        .side-h { color: #fff; font-size: 11pt; font-weight: 600; text-transform: uppercase; letter-spacing: .05em;
                  border-bottom: 1px solid rgba(255,255,255,.18); padding-bottom: 1.2mm; margin-bottom: 2.5mm; }
        .side-item { font-size: 9.3pt; line-height: 1.5; margin-bottom: .8mm; word-break: break-word; }
        .tags { display: flex; flex-wrap: wrap; gap: 1.4mm; }
        .tag { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
               border-radius: 3px; padding: .8mm 1.8mm; font-size: 8.3pt; }
        .main { padding: 13mm 11mm; }
        .name { font-size: 25pt; font-weight: 700; line-height: 1.05; }
        .title { font-size: 12pt; color: var(--accent, #2f7d8c); font-weight: 600; margin-top: 1mm; }
        .section { margin-top: 6mm; }
        .section-h { font-size: 12.5pt; font-weight: 700; color: var(--accent-dk, #1d4d57); text-transform: uppercase;
                     letter-spacing: .05em; border-bottom: 2px solid var(--accent, #2f7d8c);
                     padding-bottom: 1.2mm; margin-bottom: 3mm; }
        .summary { font-size: 9.8pt; line-height: 1.55; color: #3a4753; }
        .job { margin-bottom: 4mm; }
        .job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
        .job-role { font-size: 10.5pt; font-weight: 700; }
        .job-co { color: var(--accent, #2f7d8c); font-weight: 600; }
        .job-date { font-size: 8.8pt; color: #6b7682; white-space: nowrap; }
        .job-sum { font-size: 9.3pt; color: #3a4753; margin-top: 1mm; }
        .job ul { margin: 1.5mm 0 0 4.5mm; }
        .job li { font-size: 9.3pt; line-height: 1.45; color: #3a4753; margin-bottom: .7mm; }
        .edu { margin-bottom: 2.5mm; }
        .edu-school { font-size: 10.3pt; font-weight: 700; }
        .edu-deg { font-size: 9.3pt; color: #3a4753; }
        .edu-notes { font-size: 8.8pt; color: #6b7682; }
        @page { size: A4; margin: 0; }
        """;
}

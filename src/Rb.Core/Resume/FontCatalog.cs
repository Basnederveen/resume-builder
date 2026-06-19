namespace Rb.Core.Resume;

/// One selectable font: a CSS font-family stack plus an optional Google Fonts family name.
/// When GoogleFamily is set, the renderer injects a stylesheet link so the font loads in
/// both the on-screen preview and the (network-enabled) PDF render.
public sealed record FontOption(string Id, string Label, string Stack, string? GoogleFamily);

/// The curated set of fonts the style editor offers. Kept small on purpose — easy to choose from,
/// and a single source of truth shared by the renderer (link injection) and the UI (dropdown).
public static class FontCatalog
{
    // NOTE: GoogleLinksFor requests weights 400;600;700, so every Google family below MUST
    // offer those weights or the css2 endpoint 404s the whole stylesheet. All entries here are
    // variable or static cuts that include 400/600/700.
    public static readonly IReadOnlyList<FontOption> Fonts = new[]
    {
        // System / web-safe (no link needed)
        new FontOption("inter",      "Inter",             "\"Inter\",\"Segoe UI\",system-ui,sans-serif", null),
        new FontOption("arial",      "Arial / Helvetica", "Arial, Helvetica, sans-serif",                null),
        new FontOption("georgia",    "Georgia",           "Georgia, \"Times New Roman\", serif",         null),
        // Google web fonts (stylesheet link injected only when selected)
        new FontOption("roboto",     "Roboto",            "\"Roboto\", sans-serif",                      "Roboto"),
        new FontOption("opensans",   "Open Sans",         "\"Open Sans\", sans-serif",                   "Open Sans"),
        new FontOption("montserrat", "Montserrat",        "\"Montserrat\", sans-serif",                  "Montserrat"),
        new FontOption("plexsans",   "IBM Plex Sans",     "\"IBM Plex Sans\", sans-serif",               "IBM Plex Sans"),
        new FontOption("source",     "Source Sans 3",     "\"Source Sans 3\", sans-serif",               "Source Sans 3"),
        new FontOption("lora",       "Lora",              "\"Lora\", serif",                             "Lora"),
        new FontOption("sourceserif","Source Serif 4",    "\"Source Serif 4\", serif",                   "Source Serif 4"),
        new FontOption("plexserif",  "IBM Plex Serif",    "\"IBM Plex Serif\", serif",                   "IBM Plex Serif"),
        new FontOption("playfair",   "Playfair Display",  "\"Playfair Display\", serif",                 "Playfair Display"),
    };

    /// Returns <link> tags (or "") for any catalog fonts whose stack appears in <paramref name="stacks"/>
    /// and that require a Google web font. Deduplicated.
    public static string GoogleLinksFor(IEnumerable<string?> stacks)
    {
        var wanted = new HashSet<string>(stacks.Where(s => !string.IsNullOrWhiteSpace(s))!,
            StringComparer.OrdinalIgnoreCase);
        var families = Fonts
            .Where(f => f.GoogleFamily is not null && wanted.Contains(f.Stack))
            .Select(f => f.GoogleFamily!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
        if (families.Count == 0) return string.Empty;

        return string.Join("\n", families.Select(fam =>
        {
            var q = Uri.EscapeDataString(fam).Replace("%20", "+");
            return $"<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family={q}:wght@400;600;700&display=swap\">";
        }));
    }
}

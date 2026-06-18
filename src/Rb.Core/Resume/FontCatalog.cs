namespace Rb.Core.Resume;

/// One selectable font: a CSS font-family stack plus an optional Google Fonts family name.
/// When GoogleFamily is set, the renderer injects a stylesheet link so the font loads in
/// both the on-screen preview and the (network-enabled) PDF render.
public sealed record FontOption(string Id, string Label, string Stack, string? GoogleFamily);

/// The curated set of fonts the style editor offers. Kept small on purpose — easy to choose from,
/// and a single source of truth shared by the renderer (link injection) and the UI (dropdown).
public static class FontCatalog
{
    public static readonly IReadOnlyList<FontOption> Fonts = new[]
    {
        new FontOption("inter",   "Inter",            "\"Inter\",\"Segoe UI\",system-ui,sans-serif", null),
        new FontOption("arial",   "Arial / Helvetica", "Arial, Helvetica, sans-serif",               null),
        new FontOption("georgia", "Georgia",           "Georgia, \"Times New Roman\", serif",         null),
        new FontOption("roboto",  "Roboto",            "\"Roboto\", sans-serif",                      "Roboto"),
        new FontOption("lora",    "Lora",              "\"Lora\", serif",                             "Lora"),
        new FontOption("source",  "Source Sans 3",     "\"Source Sans 3\", sans-serif",               "Source Sans 3"),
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

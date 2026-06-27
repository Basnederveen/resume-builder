using System.Globalization;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using Rb.Core.Entities;

namespace Rb.Core.Resume;

/// Renders free-placed overlay blocks into static HTML/CSS appended to the resume document.
/// This is the trust boundary for user-authored block content: the SAME output feeds the
/// on-screen preview and the (JavaScript-disabled) PDF, so every value is encoded or allow-listed
/// here. The overlay is a body-level sibling so it is unaffected by `.page { zoom: var(--font-scale) }`
/// and its mm coordinates resolve against the true A4 paper origin in both preview and print.
public static class CustomBlockRenderer
{
    private static readonly Regex ColorRe = new("^#[0-9a-fA-F]{3,8}$", RegexOptions.Compiled);
    // Only our own upload path or an absolute https URL is allowed as an image source.
    private static readonly Regex LocalImageRe =
        new("^/uploads/[0-9a-fA-F-]+/[A-Za-z0-9._-]+$", RegexOptions.Compiled);

    /// Returns (css, html). Both empty when there are no blocks → the document is byte-identical
    /// to the pre-feature output.
    public static (string Css, string Html) Build(IReadOnlyList<CustomBlock>? blocks)
    {
        if (blocks is null || blocks.Count == 0) return (string.Empty, string.Empty);

        var ordered = blocks.OrderBy(b => b.Z).ToList();
        var maxBottom = blocks.Max(b => b.Y + b.Height);

        // min-height (not a flow spacer) extends the body box to the lowest block so both
        // body.scrollHeight (preview) and the printed page count grow without double-counting
        // the natural content height.
        var css = new StringBuilder()
            .Append("body{position:relative;")
            .Append(maxBottom > 0 ? $"min-height:{Mm(maxBottom)};" : "")
            .Append('}')
            .Append(".cb-overlay{position:absolute;top:0;left:0;right:0;width:210mm;")
            .Append("margin-left:auto;margin-right:auto;pointer-events:none;}")
            .Append(".cb-block{position:absolute;box-sizing:border-box;}")
            .ToString();

        var html = new StringBuilder("<div class=\"cb-overlay\">");
        foreach (var b in ordered) html.Append(RenderBlock(b));
        html.Append("</div>");
        return (css, html.ToString());
    }

    private static string RenderBlock(CustomBlock b) => b.Type switch
    {
        "text" => RenderText(b),
        "image" => RenderImage(b),
        "divider" => RenderDivider(b),
        "icon" => RenderIcon(b),
        _ => string.Empty,
    };

    private static string RenderText(CustomBlock b)
    {
        var style = BaseStyle(b);
        AppendFont(style, b);
        Append(style, "text-align", Align(b.Align));
        if (Color(b.BackgroundColor) is { } bg) Append(style, "background", bg);
        Append(style, "overflow", "hidden");
        var text = WebUtility.HtmlEncode(b.Text ?? string.Empty).Replace("\n", "<br>");
        return $"<div class=\"cb-block\" style=\"{style}\">{text}</div>";
    }

    private static string RenderImage(CustomBlock b)
    {
        var url = SafeImageUrl(b.ImageUrl);
        if (url is null) return string.Empty;
        var style = BaseStyle(b);
        Append(style, "object-fit", b.ObjectFit == "contain" ? "contain" : "cover");
        if (b.BorderRadius is { } r and >= 0) Append(style, "border-radius", Mm(r));
        return $"<img class=\"cb-block\" src=\"{WebUtility.HtmlEncode(url)}\" alt=\"\" style=\"{style}\">";
    }

    private static string RenderDivider(CustomBlock b)
    {
        var style = BaseStyle(b);
        var stroke = Clamp(b.StrokeWidth ?? 0.4, 0.1, 20);
        var color = Color(b.Color) ?? "#000000";
        Append(style, "border-top", $"{Mm(stroke)} solid {color}");
        return $"<div class=\"cb-block\" style=\"{style}\"></div>";
    }

    private static string RenderIcon(CustomBlock b)
    {
        var color = Color(b.Color) ?? "#000000";
        var style = BaseStyle(b);
        switch (b.Shape)
        {
            case "circle":
                Append(style, "background", color);
                Append(style, "border-radius", "50%");
                break;
            case "triangle":
                // CSS-border triangle: a zero-size box with a coloured bottom border.
                Append(style, "background", "transparent");
                Append(style, "width", "0");
                Append(style, "height", "0");
                Append(style, "border-left", $"{Mm(b.Width / 2)} solid transparent");
                Append(style, "border-right", $"{Mm(b.Width / 2)} solid transparent");
                Append(style, "border-bottom", $"{Mm(b.Height)} solid {color}");
                break;
            case "line":
                var stroke = Clamp(b.StrokeWidth ?? 0.6, 0.1, 20);
                Append(style, "border-top", $"{Mm(stroke)} solid {color}");
                break;
            default: // rect
                Append(style, "background", color);
                if (b.BorderRadius is { } r and >= 0) Append(style, "border-radius", Mm(r));
                break;
        }
        return $"<div class=\"cb-block\" style=\"{style}\"></div>";
    }

    // ---- shared geometry / style helpers ----

    private static StringBuilder BaseStyle(CustomBlock b)
    {
        var sb = new StringBuilder();
        Append(sb, "left", Mm(b.X));
        Append(sb, "top", Mm(b.Y));
        Append(sb, "width", Mm(b.Width));
        Append(sb, "height", Mm(b.Height));
        Append(sb, "z-index", b.Z.ToString(CultureInfo.InvariantCulture));
        Append(sb, "opacity", Clamp(b.Opacity, 0, 1).ToString("0.##", CultureInfo.InvariantCulture));
        var rot = Clamp(b.Rotation, -360, 360);
        if (rot != 0) Append(sb, "transform", $"rotate({rot.ToString("0.##", CultureInfo.InvariantCulture)}deg)");
        return sb;
    }

    private static void AppendFont(StringBuilder sb, CustomBlock b)
    {
        if (b.FontFamily is { } ff && SafeFont(ff) is { } font) Append(sb, "font-family", font);
        var size = Clamp(b.FontSizePt ?? 11, 4, 200);
        Append(sb, "font-size", $"{size.ToString("0.##", CultureInfo.InvariantCulture)}pt");
        Append(sb, "font-weight", Weight(b.FontWeight));
        Append(sb, "color", Color(b.Color) ?? "#000000");
    }

    private static void Append(StringBuilder sb, string prop, string val) => sb.Append(prop).Append(':').Append(val).Append(';');

    private static string Mm(double v) => v.ToString("0.###", CultureInfo.InvariantCulture) + "mm";

    private static double Clamp(double v, double lo, double hi) =>
        double.IsNaN(v) ? lo : Math.Min(hi, Math.Max(lo, v));

    private static string? Color(string? c) => c is not null && ColorRe.IsMatch(c) ? c : null;

    private static string Align(string? a) => a is "center" or "right" or "left" ? a : "left";

    private static string Weight(string? w) =>
        w is "400" or "500" or "600" or "700" or "normal" or "bold" ? w : "400";

    // A font-family value safe to inline: letters/digits/space/comma/dash/quotes only.
    private static string? SafeFont(string f) =>
        Regex.IsMatch(f, "^[A-Za-z0-9 ,\\-'\"]{1,80}$") ? f : null;

    private static string? SafeImageUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        if (LocalImageRe.IsMatch(url)) return url;
        return Uri.TryCreate(url, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps ? url : null;
    }
}

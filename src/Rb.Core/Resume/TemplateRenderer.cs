using System.Text.Json;
using Fluid;
using Rb.Contracts.Resume;
using Rb.Core.Entities;

namespace Rb.Core.Resume;

/// Renders a resume template (Fluid/Liquid HTML body + CSS) against a ResolvedResume into a full HTML
/// document. The SAME output drives the on-screen preview and the PDF, so they can never diverge.
/// Fluid is sandboxed: templates can only read the registered model members, never execute code.
public static class TemplateRenderer
{
    private static readonly FluidParser Parser = new();
    private static readonly TemplateOptions Options = BuildOptions();

    private static TemplateOptions BuildOptions()
    {
        var o = new TemplateOptions();
        o.MemberAccessStrategy.Register<ResolvedResume>();
        o.MemberAccessStrategy.Register<ResolvedProfile>();
        o.MemberAccessStrategy.Register<ResolvedSocialLink>();
        o.MemberAccessStrategy.Register<ResolvedExperience>();
        o.MemberAccessStrategy.Register<ResolvedProject>();
        o.MemberAccessStrategy.Register<ResolvedEducation>();
        o.MemberAccessStrategy.Register<ResolvedSkill>();
        return o;
    }

    public static string Render(string templateHtml, string css, ResolvedResume model, string? themeJson,
        IReadOnlyList<CustomBlock>? blocks = null)
    {
        if (!Parser.TryParse(templateHtml, out var template, out var error))
            throw new InvalidOperationException("Template parse error: " + error);

        var context = new TemplateContext(model, Options);
        var body = template.Render(context);
        var vars = ParseTheme(themeJson);
        var themeCss = BuildThemeCss(vars);
        var fontLinks = BuildFontLinks(vars);
        // Overlay (custom blocks) is appended as a body-level sibling so the template skin and its
        // `zoom: var(--font-scale)` never touch it. When the variant has no blocks both parts are
        // empty and the output is byte-for-byte identical to before this feature.
        var (overlayCss, overlayHtml) = CustomBlockRenderer.Build(blocks);
        var styleExtra = overlayCss.Length == 0 ? "" : "\n" + overlayCss;
        var bodyExtra = overlayHtml.Length == 0 ? "" : "\n" + overlayHtml;

        return $"""
            <!doctype html>
            <html lang="en">
            <head>
            <meta charset="utf-8">
            {fontLinks}
            <style>
            {themeCss}
            {css}{styleExtra}
            </style>
            </head>
            <body>
            {body}{bodyExtra}
            </body>
            </html>
            """;
    }

    private static Dictionary<string, string>? ParseTheme(string? themeJson)
    {
        if (string.IsNullOrWhiteSpace(themeJson)) return null;
        try
        {
            var vars = JsonSerializer.Deserialize<Dictionary<string, string>>(themeJson);
            return vars is { Count: > 0 } ? vars : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static string BuildThemeCss(Dictionary<string, string>? vars)
    {
        if (vars is null) return string.Empty;
        var decls = string.Join(" ", vars.Select(kv => $"--{kv.Key}: {kv.Value};"));
        return $":root {{ {decls} }}";
    }

    private static string BuildFontLinks(Dictionary<string, string>? vars)
    {
        if (vars is null) return string.Empty;
        var stacks = new[] { "font-heading", "font-body" }
            .Select(k => vars.TryGetValue(k, out var v) ? v : null);
        return FontCatalog.GoogleLinksFor(stacks);
    }
}

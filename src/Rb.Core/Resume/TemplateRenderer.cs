using System.Text.Json;
using Fluid;
using Rb.Contracts.Resume;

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
        o.MemberAccessStrategy.Register<ResolvedExperience>();
        o.MemberAccessStrategy.Register<ResolvedProject>();
        o.MemberAccessStrategy.Register<ResolvedEducation>();
        o.MemberAccessStrategy.Register<ResolvedSkill>();
        return o;
    }

    public static string Render(string templateHtml, string css, ResolvedResume model, string? themeJson)
    {
        if (!Parser.TryParse(templateHtml, out var template, out var error))
            throw new InvalidOperationException("Template parse error: " + error);

        var context = new TemplateContext(model, Options);
        var body = template.Render(context);
        var themeCss = BuildThemeCss(themeJson);

        return $"""
            <!doctype html>
            <html lang="en">
            <head>
            <meta charset="utf-8">
            <style>
            {themeCss}
            {css}
            </style>
            </head>
            <body>
            {body}
            </body>
            </html>
            """;
    }

    private static string BuildThemeCss(string? themeJson)
    {
        if (string.IsNullOrWhiteSpace(themeJson)) return string.Empty;
        try
        {
            var vars = JsonSerializer.Deserialize<Dictionary<string, string>>(themeJson);
            if (vars is null || vars.Count == 0) return string.Empty;
            var decls = string.Join(" ", vars.Select(kv => $"--{kv.Key}: {kv.Value};"));
            return $":root {{ {decls} }}";
        }
        catch (JsonException)
        {
            return string.Empty;
        }
    }
}

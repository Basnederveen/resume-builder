# Style Presets (Template Editor) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users create reusable, named "style presets" (base layout + colors + fonts + spacing) in a simple visual editor and link them to resume variants, with edits cascading live.

**Architecture:** New `StylePreset` entity owned by the user; `ResumeVariant` gains a nullable `StylePresetId`. The render pipeline prefers the linked preset's template + theme over the variant's own. The existing `themeJson` → `:root { --var }` mechanism is extended with font/spacing variables; system-template CSS references them with fallbacks equal to today's values so un-themed resumes are unchanged. A stateless `/styles/preview` endpoint renders built-in sample data for the editor's live preview.

**Tech Stack:** ASP.NET Core 8, EF Core (PostgreSQL), Fluid templating, Playwright PDF; React 18 + Vite + MUI 5, TanStack Query, Zustand.

## Global Constraints

- **Easy to customize is the priority:** visual controls only (pickers, dropdowns, slider) — no raw HTML/CSS/Liquid editing in the UI.
- **No regressions:** a variant with no preset and no theme MUST render byte-identical to today.
- **No new frontend dependency** for color picking — use native `<input type="color">`.
- **Ownership enforced** as in existing controllers: presets and templates must belong to the caller (or be system templates).
- API base path: `/api/v1/...`. Auth via existing `me.UserId` pattern.
- Theme is a flat `Dictionary<string,string>` serialized to `ThemeJson`; keys map to CSS vars `--<key>`.

---

## File Structure

**Backend (create):**
- `src/Rb.Core/Entities/StylePreset.cs` — entity.
- `src/Rb.Contracts/Resume/StyleDtos.cs` — DTOs (`StylePresetDto`, `StylePresetDetailDto`, `SaveStylePresetRequest`, `StylePreviewRequest`).
- `src/Rb.Core/Resume/SampleResume.cs` — built-in `ResolvedResume` for preview.
- `src/Rb.Core/Resume/FontCatalog.cs` — curated fonts + Google-font `<link>` resolution (shared truth).
- `src/Rb.Api/Controllers/StylesController.cs` — CRUD + preview.
- `src/Rb.Data/Migrations/<stamp>_StylePresets.cs` — EF migration (generated).

**Backend (modify):**
- `src/Rb.Data/ResumeDbContext.cs` — add `DbSet<StylePreset>` + model config.
- `src/Rb.Data/ResumeService.cs` — preset-aware render resolution.
- `src/Rb.Core/Resume/TemplateRenderer.cs` — inject font `<link>` tags for catalog fonts referenced by the theme.
- `src/Rb.Data/SystemTemplates.cs` — add font/spacing CSS variables with fallbacks.

**Frontend (create):**
- `frontend/packages/webapp/src/lib/styles.ts` — `stylesApi` + types + theme<->controls helpers.
- `frontend/packages/webapp/src/pages/TemplateStudio.tsx` — list + manage presets.
- `frontend/packages/webapp/src/pages/PresetEditor.tsx` — the visual editor with live preview.
- `frontend/packages/webapp/src/components/preset/*` — small control components (ColorField, FontField, DensityField).

**Frontend (modify):**
- `frontend/packages/webapp/src/lib/variants.ts` — add `stylePresetId` to `Variant`; extend save payload.
- `frontend/packages/webapp/src/App.tsx` — routes `/templates`, `/templates/:id`.
- `frontend/packages/webapp/src/components/AppLayout.tsx` — nav item "Templates".
- `frontend/packages/webapp/src/pages/VariantWorkspace.tsx` — Style selector writing `stylePresetId`.

---

## Theme key reference (used across tasks)

Flat string map → CSS vars. All optional; templates use `var(--key, <today's default>)`.

| Key | Meaning | Example |
|---|---|---|
| `accent` | primary accent | `#4f46e5` |
| `accent-dk` | dark accent | `#3730a3` |
| `sidebar-bg` | two-col sidebar bg | `#1f2933` |
| `sidebar-tx` | two-col sidebar text | `#cdd6dd` |
| `font-heading` | heading font stack | `Georgia, serif` |
| `font-body` | body font stack | `Inter, sans-serif` |
| `font-scale` | text-size multiplier (CSS `zoom` on page) | `1.08` |
| `section-gap` | gap between sections | `18px` |
| `line-height` | body line height | `1.45` |
| `page-margin` | page padding | `40px` |

`font-heading`/`font-body` values come from `FontCatalog` (below). Density is a frontend concept that expands to `section-gap`/`line-height`/`page-margin`.

---

## Task 1: `StylePreset` entity + DbContext + migration

**Files:**
- Create: `src/Rb.Core/Entities/StylePreset.cs`
- Modify: `src/Rb.Data/ResumeDbContext.cs`, `src/Rb.Core/Entities/ResumeVariant.cs`
- Migration: generated under `src/Rb.Data/Migrations/`

**Produces:** `StylePreset { Id, UserId, Name, BaseTemplateId, ThemeJson, CreatedAt, UpdatedAt }`; `ResumeVariant.StylePresetId (Guid?)`.

- [ ] **Step 1: Create the entity** following the `OwnedEntity` pattern used by `ResumeVariant`.

```csharp
namespace Rb.Core.Entities;

/// A reusable visual style: a base layout (ResumeTemplate) + a theme map (colors/fonts/spacing).
/// Owned by a user; linked from variants. Editing a preset cascades to all linked variants.
public class StylePreset : OwnedEntity
{
    public string Name { get; set; } = string.Empty;
    public Guid BaseTemplateId { get; set; }
    public string ThemeJson { get; set; } = "{}";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
```

- [ ] **Step 2: Add `StylePresetId` to `ResumeVariant`** — add `public Guid? StylePresetId { get; set; }` near `TemplateId`.

- [ ] **Step 3: Register in `ResumeDbContext`** — add `public DbSet<StylePreset> StylePresets => Set<StylePreset>();` and, in `OnModelCreating`, configure `Name` max length 120 and an index on `UserId` (mirror the `Templates`/variant config already present).

- [ ] **Step 4: Generate the migration**

Run: `dotnet ef migrations add StylePresets --project src/Rb.Data --startup-project src/Rb.Api`
Expected: a migration creating `StylePresets` and adding `StylePresetId` to the variants table.

- [ ] **Step 5: Build to verify it compiles**

Run: `dotnet build`
Expected: build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(styles): StylePreset entity, variant link, migration"
```

---

## Task 2: Font catalog + sample resume

**Files:**
- Create: `src/Rb.Core/Resume/FontCatalog.cs`, `src/Rb.Core/Resume/SampleResume.cs`
- Test: `tests/<existing test project>/FontCatalogTests.cs`

**Interfaces:**
- Produces: `FontCatalog.Fonts` (`IReadOnlyList<FontOption>` with `Id`, `Label`, `Stack`, `GoogleFamily?`), `FontCatalog.GoogleLinksFor(IEnumerable<string> stacks) -> string` (returns `<link>` tags for any catalog fonts whose `Stack` appears), and `SampleResume.Resolved` (`ResolvedResume`).

- [ ] **Step 1: Write the failing test**

```csharp
[Fact]
public void GoogleLinksFor_returns_link_for_google_font_only()
{
    var roboto = FontCatalog.Fonts.First(f => f.GoogleFamily != null);
    var links = FontCatalog.GoogleLinksFor(new[] { roboto.Stack });
    Assert.Contains("fonts.googleapis.com", links);

    var webSafe = FontCatalog.Fonts.First(f => f.GoogleFamily == null);
    Assert.Equal("", FontCatalog.GoogleLinksFor(new[] { webSafe.Stack }));
}
```

- [ ] **Step 2: Run it, verify it fails** — `dotnet test --filter FontCatalogTests` → FAIL (type missing).

- [ ] **Step 3: Implement `FontCatalog`** — a static curated list. Web-safe (no GoogleFamily): `Inter` (app default — treat as system, already bundled), `Arial, Helvetica, sans-serif`, `Georgia, 'Times New Roman', serif`. Google (with family): `Roboto`, `Lora`, `Source Sans 3`. `GoogleLinksFor` emits `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=...&display=swap">` for each matched Google font, dedluped; web-safe → "".

- [ ] **Step 4: Implement `SampleResume.Resolved`** — construct a realistic `ResolvedResume` (Jane Doe, 2-3 experiences, a project, education, ~8 skills, a summary) using the `ResolvedResume`/`ResolvedProfile`/etc. record constructors from `Rb.Contracts.Resume`.

- [ ] **Step 5: Run tests, verify pass** — `dotnet test --filter FontCatalogTests` → PASS.

- [ ] **Step 6: Commit** — `git commit -am "feat(styles): font catalog + sample resume for preview"`

---

## Task 3: TemplateRenderer font-link injection

**Files:**
- Modify: `src/Rb.Core/Resume/TemplateRenderer.cs`
- Test: `tests/.../TemplateRendererTests.cs`

**Interfaces:**
- Consumes: `FontCatalog.GoogleLinksFor`.
- Produces: `Render` output now includes `<link>` tags in `<head>` for any Google fonts referenced by `font-heading`/`font-body` in the theme.

- [ ] **Step 1: Write failing tests**

```csharp
[Fact]
public void Render_injects_google_font_link_when_theme_uses_one()
{
    var theme = "{\"font-body\":\"Roboto, sans-serif\"}";
    var html = TemplateRenderer.Render("<p>{{ Profile.FullName }}</p>", "", SampleResume.Resolved, theme);
    Assert.Contains("fonts.googleapis.com", html);
}

[Fact]
public void Render_unthemed_output_has_no_font_link_and_no_root_block()
{
    var html = TemplateRenderer.Render("<p>x</p>", "", SampleResume.Resolved, null);
    Assert.DoesNotContain("fonts.googleapis.com", html);
    Assert.DoesNotContain(":root", html);
}
```

- [ ] **Step 2: Run, verify fail.**

- [ ] **Step 3: Implement** — parse the theme map once; pass `font-heading`/`font-body` values to `FontCatalog.GoogleLinksFor`; insert the returned links into `<head>` before `<style>`. Keep `BuildThemeCss` behavior identical for the no-theme case (still returns "" → no `:root`).

- [ ] **Step 4: Run, verify pass.**

- [ ] **Step 5: Commit** — `git commit -am "feat(styles): inject web-font links for themed fonts"`

---

## Task 4: System templates reference new CSS variables

**Files:**
- Modify: `src/Rb.Data/SystemTemplates.cs`
- Test: `tests/.../SystemTemplatesTests.cs`

- [ ] **Step 1: Write failing test** — assert each system template's CSS contains `var(--font-body,` and `var(--section-gap,` (proving the new vars are wired with fallbacks).

```csharp
[Fact]
public void System_templates_reference_font_and_spacing_vars()
{
    foreach (var t in SystemTemplates.All())
    {
        Assert.Contains("var(--font-body,", t.Css);
        Assert.Contains("var(--section-gap,", t.Css);
    }
}
```

- [ ] **Step 2: Run, verify fail.**

- [ ] **Step 3: Implement** — in each template's CSS, replace hard-coded font-family/scale/section spacing/line-height/margins with `var(--key, <existing value>)`. The fallback must equal the current literal so un-themed output is unchanged. Add `body { font-family: var(--font-body, Inter, sans-serif); }`, page container → `zoom: var(--font-scale, 1)`, copy line-heights → `var(--line-height, <current>)`, headings → `var(--font-heading, ...)`, section spacing → `var(--section-gap, ...)`, page padding → `var(--page-margin, ...)`.

- [ ] **Step 4: Run, verify pass** (and existing renderer/snapshot tests still pass).

- [ ] **Step 5: Commit** — `git commit -am "feat(styles): system templates honor font/spacing theme vars"`

---

## Task 5: Preset-aware render resolution

**Files:**
- Modify: `src/Rb.Data/ResumeService.cs`
- Test: `tests/.../ResumeServiceRenderTests.cs` (or extend existing render tests)

**Interfaces:**
- Produces: when `variant.StylePresetId` is set and owned by the user, render uses the preset's `BaseTemplateId` + `ThemeJson`; else unchanged.

- [ ] **Step 1: Write failing test** — create a user, a system template, a `StylePreset` (BaseTemplateId = system template, ThemeJson `{"accent":"#ff0000"}`), a variant linking it; assert `GetRenderedHtmlAsync` output contains `--accent: #ff0000`. Second test: variant with no preset, no theme → output contains neither `:root` nor the accent.

- [ ] **Step 2: Run, verify fail.**

- [ ] **Step 3: Implement** in `GetRenderedHtmlAsync`: after loading the variant, if `variant.StylePresetId is { } pid`, load the preset (`db.StylePresets.FirstOrDefault(p => p.Id == pid && p.UserId == userId)`); if found, set the effective `templateId = preset.BaseTemplateId` and `themeJson = preset.ThemeJson`. Otherwise keep `variant.TemplateId` / `variant.ThemeJson`. Resolve template by effective id (reuse existing fallback chain). Pass effective `themeJson` to `Render`.

- [ ] **Step 4: Run, verify pass.**

- [ ] **Step 5: Commit** — `git commit -am "feat(styles): variants render via linked style preset"`

---

## Task 6: Styles API (CRUD + preview)

**Files:**
- Create: `src/Rb.Contracts/Resume/StyleDtos.cs`, `src/Rb.Api/Controllers/StylesController.cs`
- Test: `tests/.../StylesApiTests.cs` (follow existing controller test style; if integration harness exists, use it)

**Interfaces:**
- Produces endpoints under `/api/v1/styles`:
  - `GET /` → `IReadOnlyList<StylePresetDto>(Id, Name, BaseTemplateId)`
  - `GET /{id}` → `StylePresetDetailDto(Id, Name, BaseTemplateId, ThemeJson)`
  - `POST /` (body `SaveStylePresetRequest(Name, BaseTemplateId, ThemeJson)`) → `StylePresetDetailDto`
  - `PUT /{id}` (same body) → `StylePresetDetailDto`
  - `DELETE /{id}` → 204; nulls `StylePresetId` on linking variants
  - `POST /preview` (body `StylePreviewRequest(BaseTemplateId, ThemeJson)`) → `text/html`

- [ ] **Step 1: Write DTOs** in `StyleDtos.cs` (records).

- [ ] **Step 2: Write failing test** — POST a preset (BaseTemplateId = a system template id), expect 200 + echoed fields; GET list contains it; POST `/preview` with `{"accent":"#abcdef"}` returns HTML containing `--accent: #abcdef` and the sample name "Jane Doe".

- [ ] **Step 3: Run, verify fail.**

- [ ] **Step 4: Implement `StylesController`** — mirror `TemplatesController`/`VariantsController` (auth, `me.UserId`). Validate `BaseTemplateId` resolves to a system template or one owned by the caller (else 400). Preview: validate base template, then `TemplateRenderer.Render(template.Html, template.Css, SampleResume.Resolved, req.ThemeJson)` → `Content(html, "text/html")`. Delete: load owned preset (404 if missing), set `StylePresetId = null` on variants where it equals the id, remove the preset, save.

- [ ] **Step 5: Run, verify pass.**

- [ ] **Step 6: Commit** — `git commit -am "feat(styles): /api/v1/styles CRUD + stateless preview"`

---

## Task 7: Frontend styles API client + types

**Files:**
- Create: `frontend/packages/webapp/src/lib/styles.ts`
- Modify: `frontend/packages/webapp/src/lib/variants.ts`

**Interfaces:**
- Produces: `stylesApi { list, get, create, update, remove, preview }`; types `StylePreset`, `StylePresetDetail`, `ThemeMap` (`Record<string,string>`); density helpers `densityToVars(level) -> Partial<ThemeMap>` and `varsToDensity(map) -> level`. Adds `stylePresetId?: string | null` to `Variant` and to the save payload.

- [ ] **Step 1: Implement `styles.ts`** — follow `variants.ts`/`library.ts` `api` usage. `preview` POSTs to `/api/v1/styles/preview` and returns HTML text (use `api` text mode like `variantsApi.render`). Define `FONT_OPTIONS` (mirror backend `FontCatalog` labels/stacks) and three density presets (Compact/Normal/Roomy → `section-gap`/`line-height`/`page-margin`).

- [ ] **Step 2: Extend `Variant`** — add `stylePresetId?: string | null`; include it in the update payload type and `update` call.

- [ ] **Step 3: Typecheck** — `pnpm --filter @resumebuilder/webapp exec tsc --noEmit` → clean.

- [ ] **Step 4: Commit** — `git commit -am "feat(styles): frontend styles API client + variant link field"`

---

## Task 8: Preset control components

**Files:**
- Create: `frontend/packages/webapp/src/components/preset/ColorField.tsx`, `FontField.tsx`, `DensityField.tsx`

**Interfaces:**
- Produces: `ColorField({label, value, onChange})` (native `<input type="color">` + hex text), `FontField({label, value, onChange, options})` (MUI select of `FONT_OPTIONS`), `DensityField({value, onChange})` (MUI slider/segmented Compact/Normal/Roomy).

- [ ] **Step 1: Implement the three components** — small, controlled, themed with MUI (reuse app theme tokens). No tests needed for these trivial presentational controls; they're covered via the editor smoke test in Task 11.

- [ ] **Step 2: Typecheck** — `tsc --noEmit` clean.

- [ ] **Step 3: Commit** — `git commit -am "feat(styles): preset control components"`

---

## Task 9: Preset editor page with live preview

**Files:**
- Create: `frontend/packages/webapp/src/pages/PresetEditor.tsx`

**Interfaces:**
- Consumes: `stylesApi`, control components, `templatesApi.list`.
- Produces: route component for `/templates/new` and `/templates/:id`.

- [ ] **Step 1: Implement** — left panel: name field, base-layout select (from `templatesApi.list`, system templates), `ColorField`s (accent, accent-dk, and sidebar colors shown only when the base layout uses them), heading/body `FontField`s, base-size select, `DensityField`. Right panel: `<iframe srcDoc={previewHtml}>`. On any control change, update local `theme` state and (debounced ~300ms) call `stylesApi.preview({ baseTemplateId, themeJson })`; set `previewHtml`. Save button calls create/update then navigates to `/templates`. Use TanStack Query for load; local state for edits.

- [ ] **Step 2: Typecheck** — `tsc --noEmit` clean.

- [ ] **Step 3: Commit** — `git commit -am "feat(styles): visual preset editor with live preview"`

---

## Task 10: Template Studio list page + routing + nav

**Files:**
- Create: `frontend/packages/webapp/src/pages/TemplateStudio.tsx`
- Modify: `App.tsx`, `AppLayout.tsx`

**Interfaces:**
- Produces: `/templates` (list), `/templates/new` + `/templates/:id` (editor) routes under the protected `AppLayout`; nav item "Templates".

- [ ] **Step 1: Implement `TemplateStudio`** — `PageHeader` ("Template Studio", subtitle, "New style" action) + card grid of presets (name + base layout name) with Edit/Delete; `EmptyState` when none. Reuse existing `PageHeader`/`EmptyState` components.

- [ ] **Step 2: Wire routes** in `App.tsx` — add `/templates`, `/templates/new`, `/templates/:id` inside the `AppLayout` protected group. Import the pages.

- [ ] **Step 3: Add nav item** in `AppLayout.tsx` `navItems` — `{ label: 'Templates', to: '/templates' }`.

- [ ] **Step 4: Typecheck + build** — `pnpm --filter @resumebuilder/webapp build` → succeeds.

- [ ] **Step 5: Commit** — `git commit -am "feat(styles): Template Studio page, routes, nav"`

---

## Task 11: Variant Style selector

**Files:**
- Modify: `frontend/packages/webapp/src/pages/VariantWorkspace.tsx`

- [ ] **Step 1: Implement** — add a "Style" select listing the user's presets (`stylesApi.list`) with a "— None (use layout) —" option. Selecting a preset calls `saveMeta.mutate({ stylePresetId })`; choosing None sets it null. When a preset is selected, disable/hide the raw Template dropdown (preset governs layout); when None, show the existing Template dropdown as today. The preview iframe already refreshes via the existing render query (invalidated by `saveMeta` success).

- [ ] **Step 2: Build** — `pnpm --filter @resumebuilder/webapp build` → succeeds.

- [ ] **Step 3: Commit** — `git commit -am "feat(styles): apply a style preset to a variant"`

---

## Task 12: End-to-end verification

- [ ] **Step 1: Backend tests** — `dotnet test` → all pass.
- [ ] **Step 2: Frontend build + lint** — `pnpm --filter @resumebuilder/webapp build` and `pnpm --filter @resumebuilder/webapp lint` → clean.
- [ ] **Step 3: Manual (DB up + API + web):** apply EF migration (`dotnet ef database update` or app auto-migrate), run API + web. Create a preset in Template Studio, tweak color/font/density, see live preview update. Apply it to a variant; confirm the variant preview reflects it. Export PDF; confirm the PDF matches. Edit the preset; confirm the linked variant's preview + PDF change (live link). Confirm a variant with no preset is visually unchanged from before.
- [ ] **Step 4: Final commit** if any fixups.

---

## Self-Review (coverage vs spec)

- Data model (StylePreset + variant FK) → Task 1. ✔
- Live-link render → Task 5. ✔
- Theme schema extension (fonts/spacing) → Tasks 2–4. ✔
- Font web-link for PDF → Task 3. ✔
- API CRUD + stateless preview w/ sample data → Tasks 2, 6. ✔
- Frontend editor (easy, visual, live preview) → Tasks 7–9. ✔
- Studio page + nav + routes → Task 10. ✔
- Variant apply (Style selector) → Task 11. ✔
- Delete nulls links; ownership; no-regression invariant → Tasks 5, 6, 12. ✔
- Out-of-scope (raw code editing, per-variant overlay, sharing/versioning) → not built. ✔

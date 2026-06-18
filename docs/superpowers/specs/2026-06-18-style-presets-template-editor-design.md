# Style Presets (Template Editor) — Design

**Date:** 2026-06-18
**Status:** Approved (design); pending implementation plan

## Context

ResumeBuilder renders each resume variant from a `ResumeTemplate` (Fluid/Liquid HTML + CSS) combined with the variant's `ThemeJson` (a `{ key: value }` map injected as `:root { --key: value }` CSS custom properties). Three system templates are seeded and immutable. The rendering pipeline (`ResumeService.GetRenderedHtmlAsync` → `TemplateRenderer.Render`) already supports theme variables, and PDF export reuses the same HTML via Playwright.

Today there is **no UI** to customize a resume's appearance: `ThemeJson` can only be set via the API/DB, the Templates API is read-only (`list` only), and the only visible control is a base-template dropdown in `VariantWorkspace`.

This feature lets users **customize how their resumes look** without writing code. We add reusable **style presets** — each pairs a base layout with colors, fonts, and spacing — managed in a dedicated "Template Studio" page and linked to variants. Editing a preset cascades live to every variant that uses it.

## Decisions (confirmed with user)

- **Scope:** visual theme/style controls only — no raw HTML/CSS/Liquid editing.
- **Reuse model:** reusable, named presets (a new user-owned entity), not per-variant-only styling.
- **Controls:** colors, fonts, spacing/density, and base template (a preset bundles all four).
- **Apply behavior:** **live link** — a variant references a preset; editing the preset updates all linked variants automatically.
- **Preview data:** built-in sample resume ("Jane Doe") — stateless preview, works for users with an empty library.

## Architecture

### Data model

**New entity `StylePreset`** (`src/Rb.Core/Entities/StylePreset.cs`), table `StylePresets`:

| Field | Type | Notes |
|---|---|---|
| `Id` | `Guid` | PK |
| `UserId` | `Guid` | owner (follows existing `OwnedEntity` pattern) |
| `Name` | `string` | e.g. "Blue Compact" |
| `BaseTemplateId` | `Guid` | → `ResumeTemplate` (a system layout) |
| `ThemeJson` | `string` | the colors/fonts/spacing map (JSON) |
| `CreatedAt` / `UpdatedAt` | `DateTime` | |

**`ResumeVariant` gains a nullable `StylePresetId`** (FK → `StylePreset`).
- When set → the linked preset governs both template and theme (the live link).
- When null → today's behavior unchanged (variant's own `TemplateId`, no theme).

EF Core migration adds the `StylePresets` table and the `StylePresetId` column on variants. Deleting a preset nulls out `StylePresetId` on any linking variants (they fall back to the default template).

### Render pipeline change

In `ResumeService.GetRenderedHtmlAsync` (`src/Rb.Data/ResumeService.cs`):
- If `variant.StylePresetId` is set, load the preset and render with `preset.BaseTemplateId` as the template and `preset.ThemeJson` as the theme.
- Otherwise, the current resolution (variant `TemplateId` + `ThemeJson`, default fallback) is used unchanged.

This is the single change that makes preset edits cascade live to all linked variants. **Invariant:** a variant with no preset and no theme must render byte-identical to today (regression-tested).

### Theme schema + template changes

`ThemeJson` extends beyond the current colors. All keys are optional; templates reference them with fallbacks equal to **today's** values so un-themed resumes are unaffected.

- **Colors** (already used): `accent`, `accent-dk`, `sidebar-bg`, `sidebar-tx`
- **Fonts:** `font-heading`, `font-body`, and `font-scale` (overall text-size multiplier applied via CSS `zoom` on the page container, exposed as Small/Normal/Large — the templates size every element in `pt`, so a scale moves all type together more reliably than a single base `font-size`). Families come from a curated list (~6): web-safe stacks (Arial/Helvetica, Georgia, Times) + Inter, plus a small number of Google fonts (e.g. Roboto, Lora, Source Sans). When a chosen family requires a web font, `TemplateRenderer` injects a `<link rel="stylesheet">` for it into the rendered `<head>` so Playwright/PDF renders it correctly.
- **Spacing / density:** a single density choice (e.g. Compact / Normal / Roomy) maps to `section-gap`, `line-height`, and `page-margin`.

The 3 system templates' CSS in `src/Rb.Data/SystemTemplates.cs` are extended to reference the new variables (with fallbacks). They are re-seeded on startup via the existing `DbSeeder` upsert. A curated font catalog lives in one place (shared constant) so backend (link injection) and frontend (font dropdown) agree.

### Backend API — `/api/v1/styles`

New `StylesController` (`src/Rb.Api/Controllers/StylesController.cs`):

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/styles` | list user's presets (`id`, `name`, `baseTemplateId`) |
| `GET` | `/styles/{id}` | full preset incl. `themeJson` |
| `POST` | `/styles` | create `{ name, baseTemplateId, themeJson }` |
| `PUT` | `/styles/{id}` | update |
| `DELETE` | `/styles/{id}` | delete; nulls out linking variants' `StylePresetId` |
| `POST` | `/styles/preview` | **stateless** render of `{ baseTemplateId, themeJson }` against a built-in `SampleResume` → returns full HTML |

`TemplatesController` stays as-is, used to populate the base-layout picker. New DTOs in `src/Rb.Contracts/Resume/`. Ownership is enforced as in existing controllers (preset must belong to the caller; base template must be a system template or owned by the caller).

A static `SampleResume` (a realistic `ResolvedResume`) is added for the preview endpoint.

### Frontend

- **New route `/templates`** — "Template Studio" page (`src/pages/TemplateStudio.tsx`): lists presets as cards with a "New" action; create/edit/delete.
- **Preset editor** (`src/pages/PresetEditor.tsx` or a dialog/drawer):
  - Left: controls — base-layout picker, color pickers (native `<input type="color">`, no new dependency), font dropdowns (heading/body) + base-size, density selector.
  - Right: live preview `<iframe srcDoc>` that **debounces** `POST /styles/preview` as controls change.
  - Save persists via the styles API.
- **`styles` API client** (`src/lib/styles.ts`) + a `ThemePreset`/`StylePreset` type and a typed `theme` shape helper for serializing controls ↔ `themeJson`.
- **Navigation:** add "Templates" to `AppLayout` nav.
- **`VariantWorkspace`:** the current Template dropdown becomes a **Style** selector listing the user's presets (writes `StylePresetId` via the existing `saveMeta` PUT). When no preset is selected, it falls back to the plain base-layout dropdown (current behavior). The preview iframe already reflects the result via the existing render endpoint.

## Error handling

- Invalid/malformed `themeJson`: `TemplateRenderer.BuildThemeCss` already swallows JSON errors and emits no theme CSS — preserved.
- Deleting a preset in use: linking variants have `StylePresetId` set to null (graceful fallback), not blocked.
- Preview endpoint validates `baseTemplateId` resolves to a system template or one owned by the caller; otherwise 400/404.
- Font link injection only occurs for known catalog fonts (no arbitrary URLs).

## Testing

- **Backend unit/integration:**
  - Preset CRUD + ownership enforcement.
  - Render resolution when a variant links a preset (uses preset's template + theme); live-link cascade (edit preset → changed render for all linked variants).
  - Preview endpoint renders sample data with supplied theme.
  - New theme-variable CSS building (fonts/spacing) and font `<link>` injection.
  - **Regression:** a variant with no preset and no theme renders identically to before.
  - Deleting a preset nulls linking variants.
- **Frontend:** controls → `themeJson` serialization round-trip; debounced preview fires correctly; Style selector writes `StylePresetId`.
- **Manual E2E:** create a preset → apply to a variant → edit the preset → confirm both the variant preview **and** the exported PDF reflect the change.

## Out of scope (YAGNI)

- Raw HTML/Liquid/CSS editing.
- Per-variant style overrides layered on top of a linked preset (a variant uses either a preset or the plain layout dropdown).
- Preset sharing between users, versioning, or import/export.
- New layout structures beyond the existing 3 system templates.

## Naming note

The saved entity is a **style preset** (`StylePreset`) to avoid clashing with the existing system `ResumeTemplate`. The UI surfaces it under "Templates" / "Template Studio"; a saved item reads as a "style" built on a base layout.

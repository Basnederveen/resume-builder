# ResumeBuilder — MVP v1 Task Breakdown

**Goal of v1:** A genuinely useful, *AI-free* product — one career library, unlimited manual resume
variants (toggle/reorder blocks), template rendering, clean PDF export. No AI, no billing, no Stripe.
Those are v2.

**Definition of done for v1:** Bas can enter his whole career once, create 3 tailored variants by
toggling blocks, pick a template, and export pixel-clean A4 PDFs — deployed on the Hetzner box.

Stack = Quoter's (see `PRODUCT-PLAN.md` §8). Repo: `D:\Repositories\BasAutomationServices\ResumeBuilder`,
its own git repo, internal layout like Quoter (`frontend/`, `src/`, `docker/`).

Legend: `[S]`=small (≤½ day) · `[M]`=medium (1–2 days) · `[L]`=large (3–5 days). Order = dependency order.

---

## Epic 0 — Scaffold & infra

- [ ] **0.1 [S]** `git init` the repo; add `.gitignore` (copy Quoter's), `.editorconfig`, `global.json`
      (pin same .NET 8 SDK), `Directory.Packages.props` (central versions), `README.md`.
- [ ] **0.2 [S]** Add `BasAutomation.Core` as a git submodule (`Core/`), same as Quoter.
- [ ] **0.3 [M]** Backend solution `ResumeBuilder.sln` with projects:
      `src/Rb.Api`, `src/Rb.Core`, `src/Rb.Data`, `src/Rb.Contracts`, `src/Rb.Migrator`.
      Wire references: Api→Core,Contracts; Core→Contracts; Data→Core; Migrator→Data.
- [ ] **0.4 [M]** Frontend `frontend/` pnpm workspace mirroring `@unfolder/webapp`:
      Vite + React 18 + TS + MUI + Tailwind + react-router v6 + TanStack Query + Zustand + Vitest +
      ESLint. One package `@resumebuilder/webapp`.
- [ ] **0.5 [S]** `docker/docker-compose.yml` (dev): Postgres + api. `.env.example` with `DB_PASSWORD`.
- [ ] **0.6 [S]** Health endpoint `/health` + a "hello" `/api/v1/ping`; frontend calls it through a
      Vite dev proxy. **Milestone: full stack boots locally.**

**Acceptance:** `pnpm dev` + `dotnet run` → frontend shows data fetched from the API; Postgres up in Docker.

---

## Epic 1 — Auth (reuse Quoter's pattern)

- [ ] **1.1 [M]** EF `User` entity + `Profile` (1:1). Migration. JWT issuing/validation (same
      `Jwt__Secret` config shape as Quoter).
- [ ] **1.2 [M]** Endpoints: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`. Password
      hashing (ASP.NET Identity hasher or BCrypt).
- [ ] **1.3 [M]** Frontend: login/register pages, auth context, token storage, protected routes,
      axios/fetch interceptor attaching the JWT.
- [ ] **1.4 [S]** (Optional, defer if slow) Google OAuth — reuse Quoter's `OAuth__Google__*` flow.

**Acceptance:** Register → log in → land on an empty Dashboard; refresh keeps you logged in.

---

## Epic 2 — Career Library (the heart of v1)

### Data model (v1 subset — no AI/billing tables yet)
`User, Profile, Experience, Project, Education, Skill, ContentBlock, Tag, ContentBlockTag`.
(See `PRODUCT-PLAN.md` §5 for fields. Defer `ResumeTemplate` to Epic 4, `Subscription/AiUsage` to v2.)

- [ ] **2.1 [M]** EF entities + migration for Experience, Project, Education, Skill, ContentBlock,
      Tag, ContentBlockTag. `ContentBlock` carries `Type/Text/OwnerType/OwnerId/SortOrder`.
      All content rows have `UserId` + soft-delete `DeletedAt`.
- [ ] **2.2 [M]** Repository/service layer in `Rb.Core` with user-scoped queries (every query filters
      `UserId` — write a base query helper so you can't forget).
- [ ] **2.3 [L]** CRUD API for each type under `/library/*`:
      `experiences`, `projects`, `education`, `skills`, `blocks`, `tags`. List/create/update/
      soft-delete/reorder. DTOs in `Rb.Contracts`.
- [ ] **2.4 [M]** Frontend Career Library page: tabbed (Experiences / Projects / Education / Skills /
      Bullets). List + form editor per type (MUI forms). TanStack Query mutations.
- [ ] **2.5 [M]** Bullet management: add/edit `ContentBlock` bullets attached to an experience/project;
      reusable standalone bullets too. Drag-reorder within an owner (dnd-kit).
- [ ] **2.6 [S]** Tagging UI (assign tags to blocks/skills/experiences) — drives later filtering.
- [ ] **2.7 [S]** Profile editor (name, headline, contact, photo upload → store in Hetzner S3 or local
      for now).

**Acceptance:** Bas enters his real career (from the existing CV) entirely as structured data.

---

## Epic 3 — Resume Variants (the toggle system)

### Data model
`ResumeVariant`, `ResumeVariantBlock` (see §5). The override join is the crux:
`SourceBlockId` (traceability), `IsIncluded` (toggle), `SortOrder`, `OverrideText` (null = inherit master).

- [ ] **3.1 [M]** EF entities + migration for `ResumeVariant`, `ResumeVariantBlock`.
- [ ] **3.2 [M]** API `/variants/*`: create (blank or clone-from-variant), list, get (with resolved
      blocks), update meta (name/role/template/theme), delete.
- [ ] **3.3 [M]** API for variant composition: set included blocks, reorder, set per-block
      `OverrideText`, set `OverrideHeadline/OverrideSummary`. **Never writes `ContentBlock`** — guard
      this in the service layer + a test that asserts master rows are untouched.
- [ ] **3.4 [L]** Variant workspace UI — 3-pane:
      (1) left block tree with include toggles + drag-reorder,
      (2) center live preview,
      (3) right form editor for selected block / variant meta.
- [ ] **3.5 [M]** "Resolve" logic shared by preview + PDF: given a variant, produce the ordered,
      included, override-resolved content model. Put this in `Rb.Core` so API and renderer agree.
- [ ] **3.6 [S]** Manual diff view: master text vs variant `OverrideText` per block (word-level diff
      lib). Read-only in v1 — just "what changed."

**Acceptance:** From one library, create 3 variants differing only by included blocks/order/overrides;
master library unchanged throughout.

---

## Epic 4 — Templates & rendering

- [ ] **4.1 [M]** `ResumeTemplate` entity (system templates seeded; `Html`, `Css`, `ThemeSchemaJson`).
      Seed **2 system templates** (start by porting the existing `CV/index.html` two-column design).
- [ ] **4.2 [M]** Template renderer: takes resolved variant model + template HTML/CSS → final HTML
      string. Use a simple, safe templating approach (e.g. a tiny mustache-style binder or
      structured component-to-HTML). **Same renderer used by preview and PDF.**
- [ ] **4.3 [M]** Theme controls (colors, font, spacing, photo on/off) → `ThemeJson` on the variant,
      injected as CSS variables (the existing CV already uses CSS vars — reuse that pattern).
- [ ] **4.4 [S]** Template picker UI in the variant workspace.

**Acceptance:** Switching template/theme instantly re-renders the preview; the ported design matches
the current CV.

---

## Epic 5 — PDF export

- [ ] **5.1 [M]** `Rb.Pdf` service using **Playwright .NET** (headless Chromium): render the final
      HTML in a locked-down context (no network, JS disabled for system templates, assets/fonts
      inlined) → `page.pdf()` A4 + `printBackground`.
- [ ] **5.2 [S]** `docker/` PDF image based on `mcr.microsoft.com/playwright/dotnet`, fonts baked in
      (copy Quoter's `docker/fonts`). Memory limit in compose.
- [ ] **5.3 [S]** `POST /export/{variantId}/pdf` → returns/streams the PDF (store to S3 + presigned
      URL, or stream directly in v1).
- [ ] **5.4 [S]** Browser-instance pooling + concurrency cap + per-user rate limit (abuse guard).
- [ ] **5.5 [S]** "Export PDF" button in the variant workspace.

**Acceptance:** PDF is byte-faithful to the preview; A4; exporting 3 variants works under a basic
rate limit.

---

## Epic 6 — Deploy to Hetzner

- [ ] **6.1 [M]** Dockerfiles for `cv-api`, `cv-migrator`, `cv-pdf`; GHCR build (mirror Quoter's
      `pipelines/`). Images `ghcr.io/basnederveen/resumebuilder/*`.
- [ ] **6.2 [M]** `docker-compose.prod.yml`: api + migrator + pdf; reuse the existing Postgres
      (new `resumebuilder` DB) on the shared `unfolder-network`, Seq for logging. Memory limits
      (mind Chromium pressure on the shared box).
- [ ] **6.3 [S]** nginx: serve frontend static at `/var/www/<cv-domain>`, reverse-proxy `/api` → cv-api.
      Frontend deploy = `pnpm build` + SSH (same flow as Quoter).
- [ ] **6.4 [S]** Run migrator (`profiles: ["migrate"]`), smoke test end-to-end in prod.

**Acceptance:** Bas uses the live app to manage his CV and export PDFs from his own domain.

---

## Explicitly NOT in v1 (defer)
- All AI features, credits, `IAiService` → **v2**.
- Stripe / Subscription / billing → **v2**.
- Prompt-based template editor, Monaco HTML/CSS editor, version history, DOCX, hosted public resume,
  PDF/DOCX import parsing → **v3**.
- RabbitMQ for PDF (synchronous render is fine at v1 scale).
- LinkedIn import, collaboration, mobile app → not planned.

## Suggested build order (critical path)
`0 → 1 → 2 → 4 (port template early so preview works) → 3 → 5 → 6`.
Tip: do a thin vertical slice first — one Experience + one bullet → one variant → preview → PDF —
before fleshing out every CRUD form. Proves the whole pipeline in week 1.

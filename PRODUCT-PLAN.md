# Career Library — Product Plan

A resume/CV system built around a **single source of truth** for your career, from which you spin
off tailored variants. AI accelerates tailoring but is forbidden from inventing facts.

> Working name used throughout: **Career Library** (rename later). Tagline candidate:
> *"One career library. Infinite tailored resumes. AI that never lies about you."*

---

## 1. Product positioning

**One-liner:** A source-of-truth career system that turns one master library into unlimited
tailored resumes — with AI that rewrites and selects, but never fabricates.

**Strongest value proposition:** *Stop maintaining 12 diverging Word files.* You keep one
structured career library; every resume is a **view** over it. Tailoring a CV for a new role takes
minutes, and you can always see exactly what changed and why.

**How it's different:**

| | Classic builders (Canva, Zety, Novoresume) | AI tools (Kickresume, Teal, Rezi) | **Career Library** |
|---|---|---|---|
| Mental model | Edit a document | Generate a document | Curate a library, project views |
| Multiple variants | Copy/paste files | Some, shallow | First-class, diffable |
| AI honesty | n/a | Often hallucinates metrics/skills | **Grounded — proposes, never invents** |
| Traceability | none | none | **Every variant traces to source blocks** |
| Power users | locked templates | locked templates | **Full HTML/CSS escape hatch** |

The defensible wedge is **grounding + traceability**, not "we have AI too." Every competitor has
AI. Almost none treat the user's verified history as immutable truth and show a diff.

**Ideal first target user (pick ONE wedge):**

1. **Freelancers / contractors / consultants** *(recommended)* — they retailor a CV or capability
   statement for *every* client/proposal. Highest tailoring frequency, clear time-value, willing to
   pay. This is literally your own profile.
2. Secondary: **active tech job-seekers** (devs, engineers) applying to 20–50 roles, who care about
   keyword/ATS matching and hate hallucinated bullets.

Avoid "everyone looking for a job" — too broad, brutal CAC, dominated by incumbents. Win a niche
that tailors *often*.

---

## 2. Free vs paid split

**Free forever (the product must be genuinely useful here):**
- Career library: profile, experiences, education, skills, projects, achievements, reusable bullets.
- Unlimited resume variants (manual include/exclude/reorder of blocks).
- All base templates + theme controls (colors, fonts, spacing, photo on/off).
- PDF export (unlimited, no ugly watermark — see trust rules).
- Variant ↔ library traceability and manual diff (master vs variant).
- Data export (JSON) — your data is yours.

**Paid (AI productivity layer):**
- Job-description analyzer, resume tailoring assistant, bullet rewriter, summary generator,
  keyword matcher, skill-gap analyzer, prompt-based template/design editing, AI diff explanations.
- Optional Pro conveniences: more premium templates, custom domain hosted resume, version history
  beyond N snapshots, multiple export formats (DOCX).

**Never paywall (trust-essential):**
- Reading/editing/exporting your own data (library + at least PDF). If users can't get their
  content out for free, they won't trust you with it in.
- Basic PDF export must be clean. A tiny optional footer credit is fine; a disfiguring watermark is
  not — it reads as "crippled demo," which you explicitly want to avoid.

**AI limits — use a credit model.** Token metering is invisible and scary; per-action credits are
legible.
- 1 "action" = 1 unit of work. Suggested costs: bullet rewrite = 1, summary = 2, JD analyze = 2,
  full resume tailor = 5–8, prompt template edit = 3. Costs map roughly to token spend.
- Monthly plan grants a credit pool that resets; overage via one-time top-up packs.
- Hard backstop: per-minute and per-day rate caps regardless of credits (abuse/runaway guard).

**Pricing models (pick, A/B later):**
1. **Hybrid (recommended).** Free core forever. **Pro ~€9/mo** = ~150 credits/mo + cheaper overage
   + premium templates + DOCX. Non-subscribers can buy one-time credit packs (e.g. 50 credits €7).
   Captures both regular and occasional users.
2. **Pure credit packs.** No subscription; buy credits, they don't expire. Lowest commitment,
   great for job-seekers who go quiet for months. Weaker recurring revenue.
3. **Flat Pro, unlimited-ish.** €12/mo "fair use" unlimited AI with soft caps. Simplest to sell,
   riskiest on cost — only viable once you know real per-user token spend.

Start with **#1**, and offer **BYO API key** for power users (they pay the model provider directly;
you charge a small Pro fee). This neutralizes your AI cost risk for the heaviest users.

---

## 3. MVP scope

**MVP v1 — "The library that beats Word" (NO AI). Ship this first.**
- Auth, career library CRUD (profile, experience+bullets, education, skills, projects).
- Reusable content blocks + tags.
- Manual resume variants: pick which blocks/sections are in, reorder, per-variant title/summary.
- 1–2 solid templates + basic theming.
- Server-side PDF export.
- Master↔variant traceability (which blocks came from where).

If v1 isn't useful without AI, the whole philosophy fails. This is the test.

**MVP v2 — "Grounded AI tailoring" (first paid value).**
- JD analyzer → keyword match + skill-gap.
- Resume tailoring assistant (select/reorder/rewrite from library only).
- Bullet rewriter + summary generator.
- **Diff view** (master vs AI-tailored) + **proposed additions** flow (confirm before adding to
  library).
- Credits, subscription, billing.

**MVP v3 — "Power + polish."**
- Prompt-based template/design editor.
- Advanced HTML/CSS editor with sandboxed live preview.
- Version history, DOCX export, hosted public resume link, more templates.

**Avoid at the start:** real-time multiplayer/collab, mobile app, LinkedIn auto-import (brittle ToS
minefield — do manual paste/JSON import first), cover-letter generator, job-board integrations, ATS
"score guarantees," team/recruiter features. All are v3+ or never.

**Priority matrix (value × effort):**
- High value / low effort: career library, manual variants, PDF export, JD keyword match.
- High value / high effort: grounded tailoring + diff, prompt template editor, sandboxed CSS editor.
- Low value / high effort: LinkedIn import, collab, ATS scoring — skip early.

---

## 4. User flows

**Onboarding (first run):**
1. Sign up → "Let's build your library." Offer: paste existing resume / upload PDF/DOCX / start blank.
2. If pasted: parse into draft blocks (regex/heuristics in v1; AI-assisted in v2) → user confirms
   each block into the library. Confirmation is the point — nothing enters the library unverified.
3. Land on Dashboard with library populated and one default variant generated.

**Import/create a resume:** paste text or upload → parse → review-and-confirm screen (accept/edit
each detected experience, bullet, skill) → blocks created. Always human-in-the-loop.

**Manage career library:** list by type (Experiences, Education, Skills, Projects, Bullets). Each
item editable in a form. Bullets attach to experiences/projects but are reusable across variants.
Tagging (e.g. `#leadership`, `#dotnet`, `#offshore`) drives later filtering and AI selection.

**Create a variant manually:** New Variant → name + target role → start from blank or clone →
toggle blocks on/off (your exact original request), drag to reorder, override per-variant title/
summary → pick template/theme → preview → export.

**Create a variant with AI (paid):** New Variant → paste JD → analyzer extracts keywords/skills →
"Tailor" → AI **selects** relevant blocks, **reorders**, **rewrites** bullets (grounded), drafts a
summary → results shown as a **diff** with rationale → user accepts/rejects per change → any
proposed new claim lands in a "Proposed additions" tray needing explicit confirmation → save variant.

**Export PDF:** choose variant → server renders the live template HTML in headless Chromium → A4
PDF, byte-identical to preview → download. Rate-limited; queued under load.

**Edit HTML/CSS template (power, v3):** open template editor (Monaco) → edit HTML/CSS with live
sandboxed preview bound to the variant's data → save as personal template → sanitized on save.

---

## 5. Data model

PostgreSQL + EF Core. All content rows carry `UserId`. Soft-delete (`DeletedAt`) on content.

**User** — `Id, Email, PasswordHash/AuthProviderId, CreatedAt, PlanId, StripeCustomerId`.

**Profile** (1:1 User) — `Id, UserId, FullName, Headline, Email, Phone, Location, Website,
LinkedInUrl, PhotoUrl, DateOfBirth?`. Default contact block; variants can override display fields.

**Experience** — `Id, UserId, Company, Role, Location, StartDate, EndDate(null=present),
EmploymentType, SortOrder`. Has many ContentBlocks (its bullets).

**Project** — `Id, UserId, Name, Client?, Url?, StartDate?, EndDate?, Summary, SortOrder`. Has many
ContentBlocks. (Education same shape: `School, Degree, Field, StartDate, EndDate, Notes`.)

**Skill** — `Id, UserId, Name, Category (lang/framework/cad/tool…), Level?, SortOrder`.

**ContentBlock** — the reusable atom. `Id, UserId, Type (bullet|summary|paragraph|achievement),
Text, OwnerType (Experience|Project|Education|Standalone), OwnerId?, SortOrder, CreatedAt`.
Bullets/achievements live here so they're **reusable across variants and overridable without
touching the master**.

**Tag** + **ContentBlockTag** (and TagOnSkill/Experience) — many-to-many. `Tag(Id, UserId, Name)`.
Drives filtering and AI relevance.

**ResumeVariant** — `Id, UserId, Name, TargetRole, TargetCompany?, TemplateId, ThemeJson,
OverrideHeadline?, OverrideSummary?, JobDescriptionId?, CreatedAt, UpdatedAt`.

**ResumeVariantBlock** — the join that makes everything work. `Id, VariantId, SourceBlockId
(FK ContentBlock), SectionKey, SortOrder, IsIncluded (bool), OverrideText (nullable)`.
- `IsIncluded` = your toggle.
- `OverrideText = null` → render the master text (live link, stays in sync).
- `OverrideText != null` → render tailored text; **master untouched**; diff = master vs override.
- `SourceBlockId` = traceability. Every line on a variant points back to a library block.

**ResumeTemplate** — `Id, UserId(null=system), Name, Html, Css, IsSystem, ThemeSchemaJson, CreatedAt`.
System templates are read-only; user templates are sanitized clones.

**JobDescription** — `Id, UserId, RawText, ParsedKeywordsJson, ParsedSkillsJson, CreatedAt`.

**Subscription** — `Id, UserId, Plan, Status, StripeSubscriptionId, CurrentPeriodEnd,
MonthlyCreditAllowance`.

**AiCreditLedger** — append-only. `Id, UserId, Delta (+grant / -spend), Reason, Balance,
RelatedActionId, CreatedAt`. Balance is derived/cached. Append-only ledger = auditable, no race
conditions on a single mutable counter.

**AiUsage** — `Id, UserId, Feature, InputTokens, OutputTokens, CostEstimate, CreditsCharged, Model,
CreatedAt`. For analytics + abuse detection (separate from the billing ledger).

**Relationships:** User 1—* everything. Experience/Project/Education 1—* ContentBlock.
ResumeVariant *—* ContentBlock **through ResumeVariantBlock** (with per-variant state). Variant
1—1 Template (many variants can share one). ContentBlock *—* Tag.

---

## 6. AI feature design

**Global grounding contract (applies to every feature):**
- Context = ONLY the user's library blocks + (optional) JD. System prompt: *"You may select,
  reorder, rewrite, summarize, and condense existing content. You may NOT introduce facts, metrics,
  skills, tools, employers, dates, or claims not present in the provided content. If a stronger
  resume would need new information, return it under `proposedAdditions` for user confirmation —
  never silently insert it."*
- Structured output (JSON schema) so every change is attributable to a `sourceBlockId` and shown in
  the diff. No free-form document blobs.
- Anything in `proposedAdditions` is inert until the user confirms it into the library.

| Feature | Input | Output | Rules / grounding | UI | Credits |
|---|---|---|---|---|---|
| **JD analyzer** | Pasted JD | Keywords, required/nice skills, seniority, ATS terms | Extraction only; no resume edits | Right panel on variant; chips | 2 |
| **Tailoring assistant** | Variant + library + JD | Block selection, ordering, rewritten bullets, draft summary — all as structured ops | Library-only; each op cites sourceBlockId; new claims → proposedAdditions | Diff view, accept/reject per op | 5–8 |
| **Bullet rewriter** | One bullet (+ optional JD/tone) | 2–3 rewrites | Same meaning, no new metrics/tech | Inline popover under bullet | 1 |
| **Summary generator** | Profile + selected blocks + target role | 1–3 summary drafts | Synthesizes only included content | Summary field, pick a draft | 2 |
| **Keyword matcher** | Variant + JD | Matched / missing keywords + which blocks cover them | Only flags gaps; never auto-adds | Coverage meter + gap list | 1 |
| **Skill-gap analyzer** | Library skills + JD | Skills you have / lack / partially match | If "lacking" → suggest as proposedAdditions only | Three-column view | 2 |
| **Prompt template editor** | Current HTML/CSS + instruction | Edited HTML/CSS | Style only; cannot inject data/scripts; output sanitized | Chat beside live preview | 3 |
| **Diff/explanation** | Master vs variant ops | Per-change "why" | Explains, never edits | Diff view annotations | 0–1 |

Free vs paid: everything above is **paid** except a small free taster (e.g. keyword matcher counts
matches without rewriting — shows value, nudges upgrade).

---

## 7. UX/UI structure

**Top-level nav:**
- **Dashboard** — library completeness, variants, recent activity, credit balance, CTAs.
- **Career Library** — tabbed (Experiences / Projects / Education / Skills / Bullets), form editor.
- **Resume Variants** — list + create; opening one = the **variant workspace**.
- **Template Gallery / Editor** — pick a template; power users open HTML/CSS editor.
- **AI Tailoring** — entered from within a variant (JD paste → tailor → diff), not a separate silo.
- **Export** — usually inline ("Export PDF") per variant; a page only for batch/format options.
- **Settings / Billing** — plan, credits, top-ups, BYO key, data export, account.

**Variant workspace = the core editing surface. Three panes:**
1. Left: **block tree** (sections → blocks) with include toggles + drag-reorder.
2. Center: **live preview** (the actual template rendering).
3. Right: contextual — **form editor** for selected block, or **AI panel** (JD/tailor/diff).

**Editing experiences to offer:**
- Form editor (default, non-technical).
- Live preview pane (always visible — WYSIWYG-ish without contenteditable footguns).
- Drag-and-drop block ordering + section toggles.
- Advanced HTML/CSS editor (Monaco) for templates only, sandboxed preview.
- Version/diff view: master vs variant, and snapshot history.

Keep the master library and the variant view visually distinct so users never feel they're editing
"the truth" when they're editing a variant.

---

## 8. Technical architecture

**Reuse the Quoter stack verbatim** — same tooling, same Hetzner box, same deploy muscle memory.

> Quoter today: pnpm monorepo + **Vite + React 18 + TypeScript + MUI v5 (Emotion) + Tailwind v4 +
> react-router v6**, served as static files by **nginx** (`/var/www`). Backend = **ASP.NET Core
> .NET 8** split into `Api / Core / Data / Contracts / Worker / Migrator`, **EF Core + PostgreSQL**,
> **RabbitMQ**, **Seq + Serilog**, **JWT + OAuth (Google/Microsoft)**, **Mollie** payments,
> **Hetzner Object Storage (S3, eu-central-1)**. Shipped as **GHCR images via Docker Compose**
> (`docker-compose.yml` + `docker-compose.prod.yml`) on one Hetzner server behind nginx. Central
> package versions via `Directory.Packages.props`, pinned SDK via `global.json`.

**Repo layout:** a **standalone subfolder/repo inside `D:\Repositories\BasAutomationServices\`**
(BasAutomationServices is a container of independent projects, not a monorepo — so this lives beside
Quoter/WebConfigurator as its own git repo). Structure it *internally* like Quoter: `frontend/`
(pnpm + Vite), `src/` (.NET projects), `docker/`, `Directory.Packages.props`, `global.json`. Link
`BasAutomation.Core` as a submodule, same as the other projects.

**Frontend (Vite + React SPA — NOT Next.js):**
- `frontend/` as a pnpm workspace mirroring Quoter's `@unfolder/webapp`: Vite + React 18 + TS,
  MUI + Tailwind, react-router v6, Vitest + ESLint. (Single webapp package now; room for an `admin`
  package later like Quoter.)
- State: TanStack Query for server state, Zustand for editor-local state (block toggles, ordering).
- Monaco for the HTML/CSS editor; dnd-kit for drag-reorder.
- **One template renderer** drives both the on-screen preview and the server-side PDF. Store
  templates as **HTML + CSS strings rendered with the variant's data** (not React components) so the
  *exact* markup goes to the PDF renderer — byte-identical preview/PDF, no double implementation.
- No SSR/SEO needs for the app itself; a small static marketing page can live on the same nginx.

**Backend (ASP.NET Core .NET 8, mirror Quoter's layout):**
- `Cv.Api` (controllers/minimal APIs) · `Cv.Core` (domain + use cases) · `Cv.Data` (EF Core,
  Postgres) · `Cv.Contracts` (DTOs) · `Cv.Migrator` (one-off migrations container, same pattern as
  Quoter's `migrator` service).
- Endpoints grouped: `/auth`, `/library/*`, `/variants/*`, `/templates/*`, `/ai/*`, `/export/*`,
  `/billing/*` (Stripe webhooks under `/api/v1/webhooks/stripe`).
- Reuse `BasAutomation.Core` submodule for shared utilities/logging.
- AI endpoints pass through a single `IAiService` behind a credits-guard filter (check → reserve →
  call → settle ledger).

**Database:** PostgreSQL (already running on the box; great JSON support for `ThemeJson` /
`ParsedKeywordsJson`). New `cv` database alongside `unfolder`, or a dedicated Postgres service in the
compose file. EF Core migrations run by the `Cv.Migrator` container (`profiles: ["migrate"]`).

**PDF rendering:** **Playwright for .NET** driving headless Chromium — add it as a dedicated
container in the compose file (Microsoft's `mcr.microsoft.com/playwright/dotnet` base, fonts baked
in like Quoter's `docker/fonts`).
- Render flow: `variantId` → build the same HTML the preview uses → load in a **locked-down** browser
  context (no outbound network, JS disabled for system templates, assets inlined) → `page.pdf()` with
  A4 + `printBackground`.
- Pool/reuse browser instances; cap concurrency (Chromium is RAM-heavy — give it its own memory
  limit in compose). For a CV app the render is fast and synchronous; **skip RabbitMQ for PDF** at
  first (Quoter only needs the broker for heavy OCC fan-out). Add a queue later only if needed.
- Store generated PDFs/photos in **Hetzner Object Storage (S3)** via the same `Storage__S3__*` config
  and presigned-URL pattern Quoter already uses.

**AI service abstraction:**
- `IAiService` with one typed method per feature returning structured results. Concrete providers
  (Claude default, OpenAI optional) behind it; model configurable per feature — cheap model for
  bullet rewrites, stronger for full tailoring. Default to the latest Claude models (Opus/Sonnet 4.x).
- Always: JSON-schema structured output, the grounding system prompt, token accounting → `AiUsage`.
- Log AI calls through Serilog → Seq (same observability stack as Quoter).

**Authentication:** **Reuse Quoter's JWT + OAuth (Google/Microsoft) setup** — same `Jwt__Secret`,
`OAuth__*` config shape and callback pattern. No new auth provider to learn.

**Billing: Stripe.** Stripe Checkout for one-off credit packs and Stripe Subscriptions for Pro.
The Stripe webhook (`/api/v1/webhooks/stripe`) is the source of truth: on `checkout.session.completed`
/ `invoice.paid` it grants credits to `AiCreditLedger` and updates `Subscription`. Never trust the
client. (Quoter uses Mollie, but Stripe's first-class subscriptions, metered billing and .NET SDK
make it the better fit for a credits product — the only stack deviation worth making.)

**Deployment (same Hetzner server):**
- Build `cv-api`, `cv-migrator`, `cv-pdf` as GHCR images (`ghcr.io/basnederveen/cv/*`), add them to
  the existing compose stack (or a sibling compose project) on the **shared `unfolder-network`** so
  they reach the same Postgres if you choose to share it.
- Frontend deployed the same way as Quoter's: `pnpm build` → SSH static files to nginx
  (`/var/www/cv.<domain>`), nginx reverse-proxies `/api` to `cv-api`.
- Reuse Seq, the Docker socket conventions, and `DATA_HOST_PATH` volume patterns already on the box.
- Watch RAM: the Hetzner node already runs Postgres + RabbitMQ + Seq + Quoter workers. Chromium for
  PDF adds pressure — set a hard memory limit on the `cv-pdf` container and check headroom (consider
  a small server bump if it's tight).

**AI usage tracking & abuse prevention:**
- Reserve credits *before* the call, settle after (refund on failure).
- Per-user rate limits (per-minute/day) independent of credit balance (ASP.NET Core rate limiting).
- Max input size per feature (truncate/refuse oversized JDs).
- Log `AiUsage` with token counts; Seq alert on anomalous spend.
- BYO-key users bypass your credit cost but still hit rate limits.

---

## 9. Important implementation details

- **Reusable content blocks:** one `ContentBlock` table; bullets/summaries/achievements are blocks
  owned by an Experience/Project/Education (or standalone). Variants reference them via
  `ResumeVariantBlock`. Edit once, reflected everywhere not overridden.
- **Resume-specific overrides:** stored in `ResumeVariantBlock.OverrideText`. Null = inherit master
  (live). Non-null = variant-local copy. Master row is never written during tailoring.
- **Never modify master accidentally:** all variant edits target `ResumeVariantBlock`, never
  `ContentBlock`. Editing a master block is a deliberate, separate action in the Library UI with a
  "this affects N variants" warning. Different colors/affordances for the two contexts.
- **Safe PDF from HTML/CSS:** server-side headless Chromium, isolated context, JS disabled for
  system templates, no outbound network, inlined assets, A4 + printBackground. The same HTML powers
  the preview, so WYSIWYG is real.
- **Sanitize custom HTML/CSS:** on save, run through an allowlist sanitizer (HtmlSanitizer for .NET):
  strip `<script>`, event handlers, `javascript:` URLs, external `@import`/`url()` to untrusted
  origins. Even though it's the user's own resume, sanitize (templates may be shared/hosted later).
  Render user templates with JS disabled.
- **Prevent free-PDF abuse:** auth-required, per-user rate limit + global queue, concurrency cap,
  dedupe identical renders (cache by content hash), small queue priority for Pro. Watermark-free but
  throttled.
- **Keep AI grounded:** only pass library/JD content; structured output tied to `sourceBlockId`;
  system prompt forbidding new facts; `proposedAdditions` channel; reject/flag any output text not
  traceable to a source block (post-validate: fuzzy-match rewritten bullets to their source).
- **Diffs:** since each variant block keeps `SourceBlockId` + `OverrideText`, diff master text vs
  override per block (word-level diff lib). Section/order diffs come from comparing
  included-block sets and `SortOrder`. Show inline add/remove/reorder badges.

---

## 10. Roadmap (solo dev, realistic)

**Week 1–2 — Foundation + library.**
Auth, DB schema + migrations, library CRUD (experience/education/skill/project/blocks), tags. Basic
UI shell + nav. *Milestone: I can store my whole career as structured data.*

**Week 3–4 — Variants + PDF.**
ResumeVariant + ResumeVariantBlock, include/exclude/reorder UI, 1–2 templates, theming, Playwright
PDF export, traceability. *Milestone: I generate 3 tailored CVs from one library and export clean
PDFs — fully usable, no AI. (This is your own CV need, done.)*

**Month 2 — AI layer + billing.**
`IAiService`, JD analyzer, keyword matcher, bullet rewriter, summary generator, tailoring assistant,
diff + proposed-additions flow. Stripe subscription + credit ledger + reserve/settle. *Milestone:
first paid AI tailoring with grounded diff.*

**Month 3+ — Power + growth.**
Prompt template editor, sandboxed HTML/CSS editor, version history, DOCX, hosted public resume link,
PDF/DOCX import parsing, onboarding polish, analytics, A/B pricing, premium templates. BYO-key.

---

## 11. Risks & mitigations

- **Product risk — "is the free tier enough that nobody pays?"** Mitigate: AI is a genuine time-saver
  for frequent tailorers (your wedge); free tier wins trust and seeds the library, which is the
  switching cost. The library lock-in is the moat, not the paywall.
- **Technical risk — PDF fidelity & Playwright ops.** Headless Chromium is RAM-hungry and fiddly.
  Mitigate: pool browsers, queue, cap concurrency, identical HTML for preview/PDF, content-hash
  cache. Consider a managed render service later if it becomes a bottleneck.
- **AI cost risk.** Per-action credits mapped to real token cost; reserve-before-call; cheap models
  for cheap actions; hard rate caps; **BYO-key** for whales. Watch `AiUsage` dashboards.
- **UX complexity — library/variant/override is a lot of concepts.** Mitigate: hide the model behind
  simple verbs ("include", "tailor", "what changed"). Strong onboarding. Don't expose HTML/CSS until
  the user opts into "advanced."
- **Competition — crowded space.** Mitigate: don't compete on "AI resume." Own *grounded,
  traceable, multi-variant for frequent tailorers.* Different category, different message.
- **Legal/privacy — you hold sensitive personal data + send it to AI providers.** Mitigate: GDPR
  basics (DPA, data export/delete, EU hosting option), don't train on user data, use no-retention
  API settings, clear consent before any AI call, encrypt at rest, minimize PII sent to models.

---

## 12. Final recommendation

- **Build first:** the **non-AI career library + manual variants + clean PDF export** (your own CV
  workflow). If that isn't useful on its own, nothing else matters. It also ships you a real tool in
  ~4 weeks that you use daily.
- **Free:** library, unlimited manual variants, templates + theming, PDF export, traceability/manual
  diff, data export. Never paywall getting your own data in or out.
- **Paid:** the AI productivity layer (JD analysis, grounded tailoring, rewriting, summaries,
  keyword/skill matching, prompt template editing, AI diff explanations) on a **hybrid credit +
  Pro-subscription** model, with **BYO-key** for power users.
- **Avoid early:** LinkedIn auto-import, collab/multiplayer, cover letters, job-board integrations,
  ATS "score guarantees," mobile app, flat-unlimited AI pricing before you know real costs.
- **Unique angle:** *The only resume tool that treats your career as a source of truth — AI selects,
  reorders, and rewrites your real experience, proposes additions for your approval, and shows you
  exactly what changed. It accelerates; it never fabricates.*

**Build sequence in one line:** Library → Variants → PDF → (then, and only then) AI + billing.

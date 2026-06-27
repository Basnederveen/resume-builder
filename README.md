# ResumeBuilder

A source-of-truth career system: maintain one career library, spin off unlimited tailored resume
variants (toggle/reorder blocks), render via templates, and export clean PDFs. Optional AI tailoring
(grounded, non-fabricating) runs on your **own Anthropic API key** — bring your own key, no billing.

## Features

- **Career library** — one place for experiences, projects, education, skills and reusable bullets.
- **Resume variants** — compose a tailored resume by including/reordering library items; overrides
  per variant never mutate the source.
- **Templates & styling** — multiple templates with layout, section-reorder and typography controls.
- **PDF export** — clean, print-ready PDFs via Playwright.
- **AI tailoring (BYOK)** — rewrite a line, tailor a whole variant, chat with a resume coach, or
  build a variant from a pasted job description. Each user adds their own Anthropic API key in
  account settings; it is stored encrypted and used only for that user's requests.
- **Admin panel** — a separate system-admin SPA for users, templates and AI-usage stats.

## Stack

- **Backend:** ASP.NET Core .NET 8 — `Rb.Api`, `Rb.Core`, `Rb.Data`, `Rb.Contracts`, `Rb.Migrator`.
- **Data:** PostgreSQL + EF Core. Central package versions in `Directory.Packages.props`.
- **Frontend:** pnpm + Vite + React 18 + TypeScript + MUI + Tailwind + react-router + TanStack Query.
- **PDF:** Playwright .NET.
- **AI:** Anthropic Claude (per-user key; nothing is sent without a key configured).

## Prerequisites

- .NET SDK 8.0.4xx (pinned in `global.json`)
- Node >= 18, pnpm 8
- Docker (for Postgres)

## Run it locally

```bash
# 1. Start Postgres
cp .env.example .env
docker compose -f docker/docker-compose.yml up -d

# 2. Backend API (http://localhost:5080, Swagger at /swagger)
dotnet run --project src/Rb.Api

# 3. Frontend (http://localhost:5173, proxies /api -> 5080)
cd frontend
pnpm install
pnpm dev
```

Open http://localhost:5173 — the Dashboard shows a green "pong" chip when it reaches the API.

To use the AI features, sign in and add your Anthropic API key under **Account → AI key**
(create one at https://console.anthropic.com/settings/keys).

## Build / test

```bash
dotnet build ResumeBuilder.sln          # backend
cd frontend && pnpm -r build            # frontend (tsc + vite)
cd frontend && pnpm -r test             # vitest
```

## License

MIT — see [`LICENSE`](./LICENSE).

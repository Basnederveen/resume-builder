# ResumeBuilder

A source-of-truth career system: maintain one career library, spin off unlimited tailored resume
variants (toggle/reorder blocks), render via templates, export clean PDFs. AI tailoring (grounded,
non-fabricating) is a paid layer added in v2.

See [`PRODUCT-PLAN.md`](./PRODUCT-PLAN.md) for the full product/architecture plan and
[`TASKS-V1.md`](./TASKS-V1.md) for the v1 build breakdown.

## Stack

Mirrors the Quoter project (same Hetzner deployment target).

- **Backend:** ASP.NET Core .NET 8 — `Rb.Api`, `Rb.Core`, `Rb.Data`, `Rb.Contracts`, `Rb.Migrator`.
- **Data:** PostgreSQL + EF Core. Central package versions in `Directory.Packages.props`.
- **Frontend:** pnpm + Vite + React 18 + TypeScript + MUI + Tailwind + react-router + TanStack Query.
- **PDF:** Playwright .NET (Epic 5). **Billing:** Stripe (v2). **AI:** Claude (v2).

> Note: `BasAutomation.Core` (private Azure DevOps repo) is intentionally **not** wired in yet —
> it requires credentials. Add it as a `Core/` submodule when ready; v1 does not depend on it.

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

## Build / test

```bash
dotnet build ResumeBuilder.sln          # backend
cd frontend && pnpm -r build            # frontend (tsc + vite)
cd frontend && pnpm -r test             # vitest
```

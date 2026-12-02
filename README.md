# Cicero — Prospect Portfolio

An NBA player analytics tracker. Follow players, track their game stats and performance over time, and see how they trend through the season.

**Live:** [cicero-coral.vercel.app](https://cicero-coral.vercel.app)

This repo is **Courtside**, the Next.js frontend. Player data, game stats, and scores come from **Combine**, a separate Python data pipeline.

**In progress:** AI-generated player summaries and sentiment analysis.

## What this demonstrates

- **Authentication.** Google OAuth via Better Auth, with session cookies checked in middleware and a full session loaded in layouts. New users are sent through onboarding before they can use the app.
- **Data model.** Neon Postgres with Drizzle ORM. This app owns users, Better Auth session/account/verification tables, follows, and buy/sell transactions. Players, teams, game stats, averages, and Cicero scores are read-only here and owned by the Combine data pipeline.
- **Staging vs production.** `main` deploys to production ([cicero-coral.vercel.app](https://cicero-coral.vercel.app)) against the Neon `main` branch. A long-lived `staging` branch deploys to a separate Vercel URL and Neon `staging` database. Changes are verified on staging before merging to `main`; staging is then reset to match production.
- **Ticketed PR workflow.** Feature work is branched as `crt-XX-...` off `main` and tied to Linear CRT tickets. Vercel also builds a preview for every pull request.
- **Data fetching.** Most reads happen in Server Components. TanStack Query is wired up for client-side data that needs to stay fresh or refetch after user actions.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4, Radix UI, shadcn/ui |
| Auth | Better Auth v1.6 (Google OAuth) |
| Database | Neon (PostgreSQL) via Drizzle ORM |
| File Uploads | Uploadthing |
| Data Fetching | TanStack Query v5 |
| Animations | Motion (Framer Motion) |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| Deployment | Vercel |

---

## Prerequisites

- Node.js 22.x (see `.nvmrc` / `package.json` `engines`)
- A Google OAuth app (Client ID + Secret)
- A [Neon](https://neon.tech) database
- A [Better Auth](https://better-auth.com) secret
- An [Uploadthing](https://uploadthing.com) account

---

## Local Setup

**1. Clone and install**

```bash
git clone <repo-url>
cd cicero
npm install
```

**2. Set up environment variables**

Copy `.env.example` to `.env.local` and fill in your values. `.env.example` lists names only.

Point `DRIZZLE_DATABASE_URL` at the Neon `dev` branch. Never use the production Neon `main` branch for local or agent work. `BETTER_AUTH_URL` for local dev is `http://localhost:3000`.

**3. Database schema**

Schema changes are new Drizzle migrations:

```bash
npm run generate
```

Do not edit committed files in `server/db/drizzle/*.sql`. Do not run `db:push` or migrations against Neon `main` unless that was explicitly requested. A person setting up an empty Neon `dev` branch can apply the schema to that dev branch only.

**4. Start the dev server**

```bash
npm run dev
```

App runs at `http://localhost:3000`.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest (`*.test.ts`) |
| `npm run generate` | Generate a new Drizzle migration |
| `npm run db:push` | Push schema to the Neon `dev` branch only |
| `npm run db:refresh-dev` | Copy public NBA tables from production onto Neon `dev` (Noel, locally) |
| `npm run studio` | Open Drizzle Studio (DB browser) |
| `npm run seed` | Seed the database |

## Refreshing the dev database

Neon `dev` is an empty, schema-only copy of production. Noel refreshes public NBA reference data onto it from his laptop. Agents and CI never receive `SOURCE_DATABASE_URL`. Combine on the Raspberry Pi (`cicero-scripts`) still writes only to production.

```bash
SOURCE_DATABASE_URL='<production-url>' DEV_DATABASE_URL='<neon-dev-url>' npm run db:refresh-dev -- --yes
```

`SOURCE_DATABASE_URL` is the production database and is read with `SELECT` only. `DEV_DATABASE_URL` is the Neon `dev` branch. The script does not read `DRIZZLE_DATABASE_URL` and does not print either URL. It prints the target host and stops unless that host is the dev endpoint `ep-polished-violet-a5z53va9` (pooled or direct), or you pass `--target-host=<hostname>` for that same host, and unless you pass `--yes`.

---

## Project Structure

```
app/
  (main)/         # Authenticated routes (dashboard, players, users)
  (public)/       # Public routes (login, landing)
  onboarding/     # Onboarding flow (runs after first login)
  api/            # API routes (auth, users, uploadthing)
components/       # Shared UI components
lib/              # Auth config, data fetching, type definitions
server/
  db/             # Drizzle schema + client
middleware.ts     # Auth + onboarding redirect logic
```

---

## Auth Flow

1. User clicks "Sign in with Google" → Better Auth initiates OAuth flow
2. Google redirects back → Better Auth creates `users` row with `onboarding_status=false`
3. Middleware checks the session cookie only:
   - No session cookie → redirect to `/login`
   - Session cookie present → continue
4. Layouts load the full session and handle the onboarding redirect:
   - `(main)` layout: no session → `/login`; session but not onboarded → `/onboarding`
   - Onboarding layout: already onboarded → `/dashboard`
5. Onboarding form POSTs to `/api/users/complete-onboarding` → flips `onboarding_status=true`

## Environments

| Environment | Branch | URL | Neon DB |
|---|---|---|---|
| Local / cloud agents | feature branch | `http://localhost:3000` | `dev` (never `main`) |
| PR preview | PR branch | Vercel preview URL | per-PR Neon branch (Neon–Vercel integration) |
| Staging / demo (optional, signed-in QA) | `staging` | `https://cicero-git-staging-noel-alfaros-projects.vercel.app` | `staging` |
| Production | `main` | `https://cicero-coral.vercel.app` | `main` |

Never point `DRIZZLE_DATABASE_URL` at production Neon `main`. Production secrets live only on the Vercel production target. Previews and staging use a dev Google OAuth client, a unique `BETTER_AUTH_SECRET`, and dev Uploadthing creds. `BETTER_AUTH_URL` matches its environment.

`trustedOrigins` in `lib/auth.ts` lists production, localhost, and the staging/demo origin only. Do not add `https://*.vercel.app`.

## Branching

- `main` is production. Branch off latest `main` as `crt-XX-short-description`.
- Never develop on `staging` or branch from it. Never merge `staging` into `main`.
- Open a PR against `main`, put `Closes CRT-XX` in the body, and fill the PR template. Noel reviews and merges when CI is green.
- There is no merge-to-staging gate. If `staging` is kept for demos, update it by fast-forwarding or merging `main`.

**Starting a ticket:**
```bash
git checkout main && git pull
git checkout -b crt-XX-short-description
```

**Before finishing:**
```bash
npm ci
npm run lint
npx tsc --noEmit
npm test
DRIZZLE_DATABASE_URL=postgresql://ci@127.0.0.1/dummy npm run build
```

---

## Related

- **Combine** (Python backend): `cicero-scripts` repo — owned by Bryan
- **Linear**: [Courtside project](https://linear.app/ciceroapp) — P1 (User Platform) active through mid-May 2026
- **Vercel**: Deployed on Vercel, preview deploys on every PR

# Cicero / Prospect Portfolio — Agent Constitution

Web app where users invest in NBA players' "potential" — a score derived from in-game stats plus sentiment from online reputation.

This repo is **Courtside** (Next.js product UI). **Combine** (`bddiaz/cicero-scripts`) is the data aggregator / PR Score pipeline. Courtside reads Combine-owned tables; it does not write them.

## Stack

- **Framework**: Next.js 15 (App Router, Turbopack, React 19)
- **Auth**: Better Auth v1.6 (Google OAuth only) — `lib/auth.ts`, `lib/auth-client.ts`
- **DB**: Postgres on Neon, accessed via Drizzle ORM (`server/db/`)
- **Styling**: Tailwind v4 + shadcn/ui (Radix primitives in `components/ui/`)
- **Forms**: react-hook-form + zod
- **Uploads**: UploadThing
- **Data fetching**: TanStack Query

## Commands

- `npm run dev` — start dev server (Turbopack)
- `npm run build` — production build
- `npm test` — Vitest (`vitest run`)
- `npm run generate` — `drizzle-kit generate` (create a migration from the schema diff)
- `npm run db:migrate` — `drizzle-kit migrate` (apply committed migrations). Locally this is the Neon `dev` database only. Agents must not run this.
- `npm run db:push` — `drizzle-kit push`. Discouraged. Never use it against Neon `main`.
- `npm run db:refresh-dev` — copy public NBA tables from production onto Neon `dev` (Noel, locally only)
- `npm run seed:agent` — create or update the dev-only agent test user. Refuses production.
- `npm run studio` — Drizzle Studio
- `npx tsc --noEmit` — typecheck
- `npm run lint` — ESLint

## Verify before finishing

A change is not done until these pass locally and CI is green on the PR:

```bash
npm ci
npm run lint
npx tsc --noEmit
npm test
DRIZZLE_DATABASE_URL=postgresql://ci@127.0.0.1/dummy npm run build
```

## Auth model

- All routes under `app/(main)/` require an authed + onboarded session. Layout-level gate in `app/(main)/layout.tsx` redirects to `/login` or `/onboarding`.
- `app/onboarding/layout.tsx` redirects already-onboarded users back to `/dashboard`.
- `middleware.ts` handles cookie-based redirect for unauthed access; public paths are listed in a `PUBLIC_PATHS` set.
- New users sign in with Google → Better Auth creates `users` row with `onboarding_status=false` → `/onboarding` form → `POST /api/users/complete-onboarding` flips the flag.
- Agent sign-in is `/login/agent` (local and staging only, `noindex`, not linked). Google stays the public sign-in. Email signup stays disabled. The seeded user is `agent-tester` and already onboarded.
- Set `ENABLE_AGENT_LOGIN=true`, `AGENT_TEST_EMAIL`, and `AGENT_TEST_PASSWORD` in local `.env.local`, Cursor cloud agent secrets, and Vercel Preview. Never Vercel Production. The flag is also forced off when `VERCEL_ENV=production`, when `BETTER_AUTH_URL` or `SITE_URL` is the production host, or when `NODE_ENV=production` outside a Vercel preview.
- `npm run seed:agent` creates or updates that user on the dev database. It refuses `NODE_ENV=production`, `VERCEL_ENV=production`, and any host that is not loopback or the Neon dev endpoint. It also refuses an existing email unless that user is already `agent-tester` and has no linked Google account. Run it again to rotate the password. Never commit the values.

## DB conventions

- Schemas live in `server/db/schema/`; the auth tables (`accounts`, `sessions`, `verifications`) are in `auth.ts`, app tables in their own files.
- Combine-owned tables (`players`, `teams`, `player_stats`, `player_averages`, `cicero_scores`) live in `server/db/schema/combine.ts` and are excluded from `drizzle.config.ts` and from the Drizzle snapshot. Do not generate Courtside migrations for them, and do not add `DROP TABLE` for them. Foreign keys from Courtside tables (for example `transactions` → `players` / `player_stats`) stay in the snapshot.
- `users.id` is `text` (Better Auth uses string IDs, not uuid).
- Use snake_case column names. JS field names mostly mirror them (mix of snake_case and a few camelCase for Better Auth-required fields like `emailVerified`, `createdAt`, `updatedAt`).
- All DB access goes through `db` from `@/server/db`.
- Schema change flow:
  1. Edit the schema.
  2. Run `npm run generate` and commit the new SQL. Never edit a committed file in `server/db/drizzle/*.sql`.
  3. Apply it locally with `npm run db:migrate` against the Neon `dev` database only. Agents must not run `db:migrate`.
  4. Open a pull request into `staging`. Merging to `staging` applies the migration to dev. A release merged to `main` applies it to production (`.github/workflows/db-migrate.yml`).
- Migrations must be backward-compatible: add columns and tables first, and remove them in a later release.
- `npm run db:push` is discouraged. Never run it against Neon `main`.

## Code conventions

- Server Components by default. Add `'use client'` only when needed (state, effects, browser APIs).
- Path alias: `@/*` → repo root.
- Server-only modules: `import 'server-only'` at top (see `lib/data/users.ts`).
- Server actions go in `app/.../actions/` and are marked `'use server'`.
- Component file naming: `kebab-case.tsx`. Exports: prefer named exports for components.
- Don't write comments unless the WHY is non-obvious. Don't reference past tasks/PRs in comments.
- Always use semantic Tailwind classes for color (`bg-background`, `text-foreground`, `border-border`, etc.). Never hardcode `bg-white`, `text-black`, or other non-semantic colors — the app supports dark mode via next-themes.

## Data fetching

- **Default:** fetch in the Server Component, pass data down as props. Fast, no client JS, no loading state needed.
- **Use TanStack Query** when the data needs to stay fresh, be refetched on user interaction, or is driven by client-side state (e.g. search results, live feeds, user-triggered refreshes).
- When in doubt, start with a server fetch — it's easier to move to the client than the other way around.

## Error handling

- **Server actions:** return `{ data, error }` objects for validation and expected failures. The client renders the error message. Never throw for user-facing validation errors.
- **Unexpected failures** (DB down, network error, unhandled exception): let them throw and bubble up to the nearest `error.tsx` boundary.
- Never swallow errors silently. If you catch something, either return it or rethrow it.

## Loading and empty states

- Always implement both when building a component that fetches async data.
- **Loading:** use Suspense boundaries with skeleton components. Never show a blank screen.
- **Empty state:** show a meaningful message or CTA — not just nothing. E.g. "No players found" with a suggestion, not an empty list.

## Types

- DB types should be derived from the Drizzle schema via `drizzle-zod`, not hand-written. Migration from `lib/definitions.ts` to drizzle-zod is tracked under CRT-77 and should be done before adding new DB-coupled types.
- Once migrated: use `createSelectSchema` / `createInsertSchema` from `drizzle-zod`, derive TypeScript types with `z.infer<>`, and extend at API/form boundaries for custom validation rules.

## Testing

- Vitest. Test files are `*.test.ts`. `npm test` runs `vitest run`.
- Add or update tests when changing authorization, validation, or price/score logic.
- Do not write component tests unless the ticket asks.

## Out-of-scope findings

- If something worth improving is spotted outside the current ticket's scope, flag it and suggest a Linear issue. Do not fix it inline. Out-of-scope changes make PRs harder to review and can introduce unintended side effects.

## Feature approach

- Ask at the start of each new feature ticket: "Do you want to start from the DB schema, or sketch the UI shape first?" Default recommendation is schema-first (data model drives the UI), but defer to preference.

## Don't touch

- **`.env.local`** — do not read or write this file, and do not commit secrets, `.env`, or credentials. If env vars need to change, tell the user the name and environment; they edit values themselves.
- **Production database** — do not point tools, `DRIZZLE_DATABASE_URL`, or scripts at Neon `main`. Noel is the only person who runs `npm run db:refresh-dev`, on his laptop. Agents and CI never set `SOURCE_DATABASE_URL`.
- **`server/db/drizzle/*.sql`** — never edit committed migrations. Generate a new one with `npm run generate`.
- **`package-lock.json`** — let `npm install` manage it.

## Things to ask before doing

- Any manual write to Neon `main` (`db:push`, or a migrate outside CI). Production migrations run only from the DB migrate workflow on `main`. Agents must not run `db:migrate`.
- Deleting or truncating user/auth tables.
- Rotating secrets.
- Pushes to shared branches (`main`, `staging`), force-push, or branch deletion.
- Installing new top-level dependencies.

## Environments

| Environment | Branch | URL | Neon DB branch |
|---|---|---|---|
| Local / cloud agents | feature branch | `http://localhost:3000` | `dev` (never `main`) |
| PR preview | PR branch | Vercel preview URL | per-PR Neon branch from the Neon–Vercel integration |
| Staging | `staging` | `https://cicero-git-staging-noel-alfaros-projects.vercel.app` | `dev` |
| Production | `main` | `https://cicero-coral.vercel.app` | `main` |

**Env vars:**
- Use only the dev database via `DRIZZLE_DATABASE_URL`. Never use production credentials, and never point `DRIZZLE_DATABASE_URL` at production Neon `main`. Local and cloud agents use the Neon `dev` branch. The staging deployment uses that same dev database.
- Automatic migrations use GitHub environment secrets, not Vercel env vars. A push to `staging` uses environment `dev` and secret `DEV_DRIZZLE_DATABASE_URL`. A push to `main` uses environment `production` and secret `PROD_DRIZZLE_DATABASE_URL`. Store values in GitHub only.
- Production secrets live only on the Vercel production target.
- Previews and staging use a dev Google OAuth client, a unique `BETTER_AUTH_SECRET`, and dev Uploadthing creds.
- `BETTER_AUTH_URL` matches its environment.
- `ENABLE_AGENT_LOGIN`, `AGENT_TEST_EMAIL`, and `AGENT_TEST_PASSWORD`: local `.env.local`, Cursor cloud agent secrets, and Vercel Preview. Never Vercel Production.
- `trustedOrigins` in `lib/auth.ts`: production, localhost, and the staging/demo origin only. Never `https://*.vercel.app`.

**Google OAuth:** Production and staging/demo callback URLs must be registered as authorized redirect URIs. A new fixed environment needs its callback URL in the Google Console and in `trustedOrigins`. Preview URLs are not added as wildcard origins.

## Refreshing the dev database

Neon `dev` is an empty, schema-only copy of production. Noel refreshes public NBA reference data onto it from his laptop:

```bash
SOURCE_DATABASE_URL='<production-url>' DEV_DATABASE_URL='<neon-dev-url>' npm run db:refresh-dev -- --yes
```

`SOURCE_DATABASE_URL` is production and is used only for `SELECT`. `DEV_DATABASE_URL` is the Neon `dev` branch. The script does not read `DRIZZLE_DATABASE_URL` and does not print either URL. It refuses to run unless the target host is the dev endpoint `ep-polished-violet-a5z53va9` (pooled or direct) or `--target-host=<hostname>` matches the target, and unless `--yes` is passed.

Agents and CI never receive `SOURCE_DATABASE_URL` and must not run this script. Combine on the Raspberry Pi (`cicero-scripts`) still writes only to production.

## Branching

Always branch off the latest `staging`. Name the branch `crt-XX-short-description` after the Linear ticket. Open the pull request into `staging`, never `main`. The only pull request that targets `main` is a release from `staging` to `main`.

**Branches:**
- `staging` — integration branch. Feature branches come off the latest `staging`, and feature pull requests merge here. Vercel deploys it to https://cicero-git-staging-noel-alfaros-projects.vercel.app using the Neon `dev` database.
- `main` — production. Vercel Production deploys from `main`.
- `crt-XX-short-description` — feature branch for Linear ticket CRT-XX.

**Starting a new ticket:**
```bash
git fetch origin staging
git checkout staging && git pull origin staging
git checkout -b crt-XX-short-description
```

**Pull requests:**
- Open feature pull requests into `staging`. Do not open them into `main`.
- Only a release pull request goes from `staging` into `main`. Open it with Actions → Release (see below). Do not push to `main` or `staging`.
- Agents open pull requests and never merge, approve, or force-push.
- Put `Closes CRT-XX` in the PR body and fill `.github/pull_request_template.md`.
- Noel reviews and merges when the `CI` check is green.
- Before opening a pull request, run lint, typecheck, test, and build (see Verify before finishing).
- Database access uses the dev database via `DRIZZLE_DATABASE_URL` only. Never use production credentials.

**Release:**
- Run the Release workflow (`workflow_dispatch`) with a version such as `v0.46`. It opens or updates a pull request titled `Release v0.46` from `staging` into `main`. The body is `git log main..staging`.
- Repository setting **Allow GitHub Actions to create and approve pull requests** must be on (Settings → Actions → General → Workflow permissions). Without it, that workflow cannot open the pull request.
- After that pull request is merged, the Tag release workflow tags the merge commit and creates a GitHub Release. It does nothing for any other pull request.
- `main` only allows squash merges. The tag points at that squash commit.

## Commit style

- Do NOT add `Co-Authored-By` trailers to commit messages.

## Scratchpad

`scratchpad.md` lives at the repo root and is gitignored. Personal notes only. When the user says "note that in the scratchpad," append a new entry to that file.

## Documentation

Notion is the documentation hub (Cicero teamspace). When a session changes how the system works at a meaningful level, flag a one-line Notion update at the end. Do not suggest updates for bug fixes, UI tweaks, or refactors within existing patterns.

Relevant pages:
- **Architecture** — shared DB, data flow, external APIs, PR Score formula
- **Courtside** — stack, auth model, routes, schema, env vars
- **Development Workflow** — Linear process, branching, PR rules, bug triage

## External tools

When available in the session, prefer connected Notion, Linear, Neon, GitHub, and Vercel tools for docs, tickets, DB inspection, PRs, and deployments. Ask before destructive database queries, pushes to shared branches, or merges.

## Useful context

- Solo Courtside ownership (Linear team `CRT`). Combine is owned by Bryan Diaz (Linear team `CMB`).
- Branding: user-facing "Prospect Portfolio"; repo/codebase still uses "cicero".
- Demo login was removed during the Better Auth migration. Do not re-introduce it.
- Combine owns and writes: `players`, `teams`, `player_stats`, `player_averages`, `cicero_scores`. Courtside owns: `users`, auth tables, `follows`, `transactions` (and future product tables).

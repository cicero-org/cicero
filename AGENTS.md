# Cicero / Prospect Portfolio — Agent Constitution

Web app where users invest in NBA players' "potential" — a score derived from in-game stats plus sentiment from online reputation.

This repo is **Courtside** (Next.js product UI). **Combine** (`bddiaz/cicero-scripts`) is the data aggregator / PR Score pipeline. Courtside reads Combine-owned tables; it does not write them.

## Public repo: disclose nothing security-relevant

This repository is public. The rule covers PR titles and descriptions, commit messages, code comments, docs, tests, and issue or PR comments.

Never include secret values; env var setup steps or which environments a feature or flag is enabled in; database, branch, endpoint, or host identifiers; test account usernames or emails; details of auth, security guards, rate limits, or bypass conditions; or infrastructure details (servers, IPs, Pi, or Vercel/Neon project ids).

No links to cursor.com agent runs or artifacts, and no agent ids. Put screenshots in the PR as uploaded images or leave them out.

Keep PR descriptions to a short summary of what changed and why. Send setup and ops details to the maintainer privately, not into the repo.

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
- `npm run db:migrate` — apply committed migrations. Agents must not run this.
- `npm run db:push` — discouraged. Agents must not run it.
- `npm run db:refresh-dev` — maintainer only. Agents must not run this.
- `npm run seed:agent` — seed the agent test user.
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
npm run build
```

## DB conventions

- Schemas live in `server/db/schema/`; the auth tables (`accounts`, `sessions`, `verifications`) are in `auth.ts`, app tables in their own files.
- Combine-owned tables (`players`, `teams`, `player_stats`, `player_averages`, `cicero_scores`) live in `server/db/schema/combine.ts` and are excluded from `drizzle.config.ts` and from the Drizzle snapshot. Do not generate Courtside migrations for them, and do not add `DROP TABLE` for them. Foreign keys from Courtside tables (for example `transactions` → `players` / `player_stats`) stay in the snapshot.
- `users.id` is `text` (Better Auth uses string IDs, not uuid).
- Use snake_case column names. JS field names mostly mirror them (mix of snake_case and a few camelCase for Better Auth-required fields like `emailVerified`, `createdAt`, `updatedAt`).
- All DB access goes through `db` from `@/server/db`.
- Schema change flow:
  1. Edit the schema.
  2. Run `npm run generate` and commit the new SQL. Never edit a committed file in `server/db/drizzle/*.sql`.
  3. Agents must not run `db:migrate`. Migrations apply through the migrate workflow.
  4. Open a pull request into `staging`.
- Migrations must be backward-compatible: add columns and tables first, and remove them in a later release.
- `npm run db:push` is discouraged. Agents must not run it.

## Code conventions

- Server Components by default. Add `'use client'` only when needed (state, effects, browser APIs).
- Path alias: `@/*` → repo root.
- Server-only modules: `import 'server-only'` at top (see `lib/data/users.ts`).
- Server actions go in `app/.../actions/` and are marked `'use server'`.
- Component file naming: `kebab-case.tsx`. Exports: prefer named exports for components.
- Don't write comments unless the WHY is non-obvious. Don't reference past tasks/PRs in comments.
- Always use semantic Tailwind classes for color (`bg-background`, `text-foreground`, `border-border`, etc.). Never hardcode `bg-white`, `text-black`, or other non-semantic colors — the app supports dark mode via next-themes.
- For frontend UI and animation work, follow `.cursor/skills/` (`animate`, `break-ui`, `emil-design-eng`, `learn-taste`, `prototype`, `review-animations`).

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

- **`.env.local`** — do not read or write this file, and do not commit secrets, `.env`, or credentials. If an env var must change, tell the maintainer the name privately. No values or setup notes in the repo.
- **Production database** — do not point tools, the database URL, or scripts at production. Agents must not run `npm run db:refresh-dev`.
- **`server/db/drizzle/*.sql`** — never edit committed migrations. Generate a new one with `npm run generate`.
- **`package-lock.json`** — let `npm install` manage it.

## Things to ask before doing

- Any manual write to the production database, or a migrate outside CI. Production migrations run only from the DB migrate workflow. Agents must not run `db:migrate`.
- Deleting or truncating user/auth tables.
- Rotating secrets.
- Pushes to shared branches (`main`, `staging`), force-push, or branch deletion.
- Installing new top-level dependencies.

## Branching

Always branch off the latest `staging`. Name the branch `crt-XX-short-description` after the Linear ticket. Open the pull request into `staging`, never `main`. The only pull request that targets `main` is a release from `staging` to `main`.

**Branches:**
- `staging` — integration branch. Feature branches come off the latest `staging`, and feature pull requests merge here.
- `main` — production.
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
- Never commit or publish production credentials.

**Release:**
- Run the Release workflow (`workflow_dispatch`) with a version such as `v0.46`. It opens or updates a pull request titled `Release v0.46` from `staging` into `main`. The body is `git log main..staging` plus a hidden `<!-- release-version: v0.46 -->` marker.
- Repository setting **Allow GitHub Actions to create and approve pull requests** must be on (Settings → Actions → General → Workflow permissions). Without it, that workflow cannot open the pull request.
- After a pull request from `staging` into `main` is merged, the Tag release workflow reads that marker, or the first version in the title, and creates an annotated tag on the merge commit. It then publishes a GitHub Release named `Release <version>` with generated notes. An existing tag is left unchanged. An existing release is left unchanged. It does nothing when the pull request is closed without merging, is not from `staging` into `main`, or has no valid version. It never force-pushes tags.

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

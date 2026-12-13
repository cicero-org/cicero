# Prospect Portfolio

Follow NBA players through **Pulse Rating** — a live score of on-court potential. Sign in, browse Explore, and open a player page. Sentiment, watchlists, and trading are coming.

This repo is **Courtside**, the Next.js product. **Combine** computes the rating; Courtside reads it.

![Landing](docs/readme/landing-light.png#gh-light-mode-only)
![Landing](docs/readme/landing-dark.png#gh-dark-mode-only)
![Explore](docs/readme/explore-light.png#gh-light-mode-only)
![Explore](docs/readme/explore-dark.png#gh-dark-mode-only)
![Player](docs/readme/player-light.png#gh-light-mode-only)
![Player](docs/readme/player-dark.png#gh-dark-mode-only)

## Today vs coming next

**Live:** Pulse Rating from game stats, Explore, player pages, follows, profiles.

**Coming:** Online sentiment in the score, watchlists, buying and selling.

```
Combine (pipeline)  →  Pulse Rating  →  Courtside (this app)
```

## Stack

Next.js 15 (App Router), TypeScript, Tailwind v4, Better Auth (Google OAuth), Drizzle on Postgres, TanStack Query, Recharts. CI runs lint, typecheck, tests, and a production build on every pull request.

## Development

Branch `crt-XX-…` off `staging`. Open pull requests into `staging`, never `main`. Production ships only as a release from `staging` to `main`.

```bash
npm ci
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Release and migrations

Feature work lands on `staging` first. Production ships when a release pull request from `staging` into `main` is merged.

1. In GitHub, run **Actions → Release** with a version such as `v0.46`.
2. Review the `staging` → `main` pull request titled `Release v0.46` and merge with a merge commit.
3. That merge tags the commit and publishes a GitHub Release. An existing tag or release is left unchanged.

Schema: edit files under `server/db/schema/`, run `npm run generate`, and commit the new SQL. Do not edit a committed file in `server/db/drizzle/*.sql`. Combine owns `players`, `teams`, `player_stats`, `player_averages`, and `cicero_scores` — Courtside migrations must not drop those tables.

## Related

- **Combine** (Python pipeline): `cicero-scripts`
- **Linear**: Courtside (`CRT`)

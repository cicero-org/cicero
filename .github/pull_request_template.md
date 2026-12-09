## Linear
- Closes CRT-XX
- Branch: `crt-XX-short-description` off latest `staging`
- Base: `staging` (feature pull requests never target `main`)

## What changed
<!-- 1–3 sentences. -->

## Agent checklist
- [ ] Linked the Linear CRT issue (`Closes CRT-XX`)
- [ ] Branched `crt-XX-…` from current `staging`
- [ ] Pull request targets `staging` (a release pull request is the only `staging` → `main` pull request)
- [ ] CI green (`CI` check: npm ci, lint, tsc --noEmit, npm test, build)
- [ ] Tests added/updated when behavior changed
- [ ] Migrations: new Drizzle migration if schema changed; old SQL untouched; no db:push against Neon main
- [ ] Dev database only, via `DRIZZLE_DATABASE_URL`; no production credentials
- [ ] Env var changes listed below (name + environment), no values
- [ ] No secrets, .env, or credentials committed
- [ ] No security-relevant setup details in the description, comments or docs (public repo).
- [ ] Screenshots for UI changes
- [ ] Preview checked

## Env var changes
<!-- Name, target (production / preview / development), why. Blank if none. -->

## Preview notes
<!-- What you checked, anything you couldn't test. -->

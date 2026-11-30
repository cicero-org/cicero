## Linear
- Closes CRT-XX
- Branch: `crt-XX-short-description` off latest `main`

## What changed
<!-- 1–3 sentences. -->

## Agent checklist
- [ ] Linked the Linear CRT issue (`Closes CRT-XX`)
- [ ] Branched `crt-XX-…` from current `main` (not `staging`)
- [ ] CI green (npm ci, lint, tsc --noEmit, npm test, build)
- [ ] Tests added/updated when behavior changed
- [ ] Migrations: new Drizzle migration if schema changed; old SQL untouched; no db:push against Neon main
- [ ] Env var changes listed below (name + environment), no values
- [ ] No secrets, .env, or credentials committed
- [ ] Screenshots for UI changes
- [ ] Preview checked (staging/demo URL if sign-in needed)

## Env var changes
<!-- Name, target (production / preview / development), why. Blank if none. -->

## Preview notes
<!-- What you checked, anything you couldn't test. -->

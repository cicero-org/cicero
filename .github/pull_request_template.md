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
- [ ] Migrations: new Drizzle migration if schema changed; old SQL untouched; agents do not push the schema
- [ ] No production credentials
- [ ] Env var changes: name only (no values or setup details); send setup notes to the maintainer privately
- [ ] No secrets, .env, or credentials committed
- [ ] No security-relevant setup details in the description, comments or docs (public repo).
- [ ] No links to cursor.com agent runs or artifacts, and no agent ids. Put screenshots in the PR as uploaded images or leave them out.
- [ ] Screenshots for UI changes
- [ ] Preview checked

## Env var changes
Name only (no values or setup details). Send setup notes to the maintainer privately.

<!-- Blank if none. -->

## Preview notes
<!-- What you checked, anything you couldn't test. -->

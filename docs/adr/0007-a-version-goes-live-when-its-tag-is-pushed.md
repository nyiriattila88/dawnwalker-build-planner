# ADR 0007: A version goes live when its tag is pushed

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The planner is served by GitHub Pages. Work lands on `main` continuously, and not every commit is a
release.

## Decision

Pushing `main` or a pull request runs CI only (`.github/workflows/ci.yml:5-9@1dea53c`). Pushing a tag
`v*.*.*` runs the Release workflow (`.github/workflows/release.yml:7@1dea53c`):

1. It checks that the tag names the version in `package.json` and that `CHANGELOG.md` has its entry
   (`release.yml:23-31@1dea53c`).
2. It runs CI on the tag, then deploys the build to GitHub Pages (`release.yml:41-53@1dea53c`).
3. After the deploy it publishes a GitHub release with that version's CHANGELOG section
   (`release.yml:55-80@1dea53c`).

One deployment runs at a time, a running one is never cut short (`release.yml:11-13@1dea53c`). The page
footer shows the version, the commit and the build date, injected by `vite.config.ts`
(`vite.config.ts:21-24@1dea53c`, `src/app/release.ts@1dea53c`), so what is live is never a guess.

## Considered

- **Deploying every push to `main`.** Unreleased work would go live, and a release would no longer mean
  what went out.

## Consequences

- Pushing a tag is the production action. It is a separate decision from pushing `main`.
- A release needs the version in `package.json` and a CHANGELOG entry, the `/release` skill walks
  through it (`AGENTS.md:67-70@1dea53c`).

Not verified: the workflows were not run for this record.

## Sources

- `.github/workflows/ci.yml:5-9@1dea53c`
- `.github/workflows/release.yml:1-13,23-31,41-80@1dea53c`
- `vite.config.ts:21-24@1dea53c`
- `src/app/release.ts@1dea53c`

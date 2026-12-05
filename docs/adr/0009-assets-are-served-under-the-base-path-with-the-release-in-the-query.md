# ADR 0009: Assets are served under the base path with the release in the query

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

GitHub Pages serves the site under `/dawnwalker-build-planner/`, and it lets a browser keep a file for
ten minutes (`src/planner/asset-urls.ts:1-3@1dea53c`).

## Decision

The base path is set once, in `vite.config.ts` (`base: '/dawnwalker-build-planner/'`,
`vite.config.ts:19@1dea53c`). Files under `public/images/` are referenced at runtime through
`import.meta.env.BASE_URL` in `src/planner/asset-urls.ts`, and every URL carries the release as
`?v=<version>`, so a browser fetches an image that a release replaced under the same name
(`src/planner/asset-urls.ts:4-5@1dea53c`). The icons are named after the ids in `src/data/`.

## Considered

- **Absolute paths from the site root.** They break as soon as the site is served below a path.
- **No version in the URL.** A replaced image would show stale for up to ten minutes after a release.

## Consequences

- Renaming an id in `src/data/` loses its icon (`AGENTS.md:54-57@1dea53c`).
- A new kind of asset gets its own function in `asset-urls.ts`, so the base path and the version stay in
  one place.

Not verified: the ten-minute cache time is the one the code comment states, it was not measured.

## Sources

- `src/planner/asset-urls.ts:1-16@1dea53c`
- `vite.config.ts:19-22@1dea53c`
- `AGENTS.md:54-57@1dea53c`

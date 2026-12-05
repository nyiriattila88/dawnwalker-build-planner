# ADR 0005: The layers are enforced by ESLint import rules

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The game rules have to be testable without a browser, so they must not know about React or the page.

## Decision

The code is split into `src/data/`, `src/catalog/`, `src/build/`, `src/planner/` and `src/app/`, and a
layer imports only from the layers before it in that list. `src/main.tsx` is the composition root.
ESLint enforces this with `import-x/no-restricted-paths` zones (`eslint.config.js:44-63@1dea53c`), and
`no-restricted-imports` bans `react` in `src/data/`, `src/catalog/` and `src/build/`
(`eslint.config.js:68-71@1dea53c`). A wrong import fails `pnpm check`.

## Considered

- **A convention in the documentation only.** A rule that nothing checks erodes with the first
  convenient import.

## Consequences

- The model and the catalog run in Node under Vitest, and only the component tests need jsdom
  (`docs/architecture.md:72-82@1dea53c`).
- A new folder under `src/` has to be added to the zones.

Not verified: that the zones cover every way to reach a layer, such as a dynamic `import()`.

## Sources

- `eslint.config.js:44-71@1dea53c`
- `docs/architecture.md:7-21@1dea53c`
- `AGENTS.md:18-30@1dea53c`

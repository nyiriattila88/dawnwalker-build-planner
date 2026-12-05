# ADR 0006: An estimated cost is never shown as the game's number

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The game shows what a rank costs only while that rank is still to learn, so not every cost has been
read from the game (`docs/data.md@1dea53c`). The totals need a number for every rank.

## Decision

Every rank has a `cost.estimated` flag (`src/data/ranks.ts:6@1dea53c`) and every perk a
`timingEstimated` flag for its day or night label (`src/planner/info-panel.tsx:133@1dea53c`). What is
estimated follows a stated pattern and is marked with `≈` in the info panel and in the totals. A flag
is set to `false` only with the game's own screen as the source, and the tables in `docs/data.md` are
updated in the same change.

## Considered

- **Leaving unread costs out.** The totals would be incomplete without saying so.
- **Showing estimates like read numbers.** The planner would claim to know what it does not.

## Consequences

- The planner stays useful before every cost is read, and it says where it is guessing.
- Making an estimate exact is a data change, and the pinned build codes do not depend on costs
  (`docs/data.md@1dea53c`).

Not verified: which costs have been read from the game since release 1.4.0.

## Sources

- `src/data/ranks.ts:6@1dea53c`
- `src/planner/info-panel.tsx:133@1dea53c`
- `docs/data.md@1dea53c`
- `AGENTS.md:44-46@1dea53c`

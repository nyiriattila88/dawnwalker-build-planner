# ADR 0008: The tree pane keeps the game's pixels

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The character screen of the game draws each tree with lines that run down from a parent to its child's
row and then across (`docs/architecture.md:59-63@1dea53c`). The planner should look like that screen.

## Decision

Node positions in the data are the centres of the nodes on a 1920 by 1080 screenshot of the character
screen. `src/planner/geometry.ts` holds the view and the grids in those pixels
(`src/planner/geometry.ts:4-14@1dea53c`). `FitToWidth` shows the pane at its own size and scales it down
with a CSS transform when there is less room (`src/planner/fit-to-width.tsx:26-31@1dea53c`), instead of
laying the tree out again.

## Considered

- **A responsive re-layout.** The tree would stop matching the game's drawing, and the lines would need
  routing again for every width.

## Consequences

- A narrow screen sees a smaller tree, not a different one.
- A position read from the screen has to be divided by the scale before it meets the layout.
- Changing a position in the data moves a node and its lines together.

Not verified: how readable the smallest scale is on a real phone.

## Sources

- `src/planner/geometry.ts:1-19@1dea53c`
- `src/planner/fit-to-width.tsx:9-31@1dea53c`
- `docs/architecture.md:57-63@1dea53c`
- `AGENTS.md:52-53@1dea53c`

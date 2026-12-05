# ADR 0004: The catalog checks every reference and stops on a broken one

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The game data is plain typed values in `src/data/`, edited by hand. A build code adds ranks in data
order, which works only when a perk comes after the perk it requires
(`src/catalog/catalog.ts:83@1dea53c`).

## Decision

`createCatalog` joins the data into lookups and checks every reference once, when the page starts
(`src/catalog/catalog.ts:64-112@1dea53c`):

- a perk's `requires` resolves to a perk, never to itself through a chain, and stays in its own tree
- a parent comes before its children in data order
- each tree's slot perk sits in that tree
- no two abilities of a tree share a cell of the grid

A broken reference throws an `Error`, so the page does not open. Lookups by id are total:
`catalog.perk(id)` throws on an unknown id (`src/catalog/catalog.ts:52-57@1dea53c`).

## Considered

- **Tolerating broken data.** A tree that cannot be built, or build codes that change meaning without a
  sound, would reach the user instead of the author.

## Consequences

- A data mistake fails loudly and early, and the tests build the real catalog
  (`src/catalog/catalog.test.ts@1dea53c`, `src/app/app.test.tsx@1dea53c`), so CI sees it.
- The rest of the code works with resolved objects and never checks for a missing one.

Not verified: that every possible mistake in `src/data/` is covered by one of these checks.

## Sources

- `src/catalog/catalog.ts:52-57,64-112@1dea53c`
- `docs/architecture.md:23-29@1dea53c`

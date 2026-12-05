# ADR 0002: Every game rule lives in the `Build` model

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

A perk opens only after the perk it requires, an Ultimate Perk needs points spent on its tree, and an
ability sits only in a slot its tree has. Taking one rank back can invalidate several other choices.

## Decision

`Build` holds the perk and ability ranks, one Ultimate Perk per tree, the abilities on the wheel and the
two quickslot sets (`src/build/build.ts:40-42@1dea53c`). Commands change it and return nothing, queries
read it and change nothing. Every command ends in `#normalize`, which takes back whatever the change
left without its requirement (`src/build/build.ts:314-343@1dea53c`): the perks below a perk that lost
its first rank, an Ultimate Perk whose tree is under its point threshold, an ability in a slot the tree
no longer has, and a quickslot whose ability left the wheel. So a build is valid after every command.

Components call the commands and never decide what is allowed. React only sees a new build: `useBuild`
runs a change on a clone (`apply(draft => ...)`), and components receive a `BuildView`, the type of
`Build` without its commands (`src/build/build.ts:38@1dea53c`, `src/app/use-build.ts:34-40@1dea53c`).

## Considered

- **Rules in the components.** A rule would be repeated on every path that changes a build and could be
  tested only through the page, and one forgotten path would leave an invalid build.

## Consequences

- A new rule goes into the model with a test, never into a component.
- `Build` is mutable inside, so a change always goes through `apply`, and the type check proves that a
  `BuildView` has none of the commands (`src/build/build-view.test.ts@1dea53c`).
- Build codes are decoded through the same commands, which is what lets a code be checked against the
  rules, see [ADR 0003](0003-a-build-is-written-as-one-mixed-radix-number-with-a-leading-mark.md).

Not verified: the cost of cloning a build on every change on a slow device.

## Sources

- `src/build/build.ts:38-42,314-343@1dea53c`
- `src/app/use-build.ts:34-40@1dea53c`
- `docs/architecture.md:31-42@1dea53c`
- `AGENTS.md:49-51@1dea53c`

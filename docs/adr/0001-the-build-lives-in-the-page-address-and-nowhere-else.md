# ADR 0001: The build lives in the page address and nowhere else

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

The planner is a static page on GitHub Pages, so it has no server (`docs/architecture.md:3-5@1dea53c`).
A planned build has to travel as a link that opens exactly the build it was copied from.

## Decision

The build is held in the `build` query parameter of the page address, as a build code
(`src/app/build-address.ts:10@1dea53c`). A plain address opens an empty build. `show` puts the code
into the address bar with `history.replaceState`, so editing adds no history entries
(`src/app/build-address.ts:40@1dea53c`). Nothing is stored in the browser.

When the page was opened with a code it cannot read and the build is still the one it opened with, the
address is left as it was instead of being overwritten with an empty build
(`src/app/use-build.ts:28-32@1dea53c`).

## Considered

- **Browser storage.** It does not travel with a link, and a shared link must open the same build on
  every device.
- **A server-side store.** The site is static, a server would be a new thing to run and pay for.

## Consequences

- A build survives only as a link or a copied code. Clearing the browser loses nothing, and moving to
  another device needs the link.
- The code has to stay short because it travels in a URL, see
  [ADR 0003](0003-a-build-is-written-as-one-mixed-radix-number-with-a-leading-mark.md).
- Safari refuses more than 100 history changes in 30 seconds, so `show` swallows that error and the
  planner keeps working (`src/app/build-address.ts:39-44@1dea53c`).

Not verified: how chat apps and link shorteners treat the longest codes.

## Sources

- `src/app/build-address.ts:10,26-46@1dea53c`
- `src/app/use-build.ts:28-32@1dea53c`
- `AGENTS.md:47-48@1dea53c`
- `docs/architecture.md:3-5@1dea53c`

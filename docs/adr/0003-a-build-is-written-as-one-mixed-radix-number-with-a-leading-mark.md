# ADR 0003: A build is written as one mixed-radix number with a leading mark

- Status: Accepted (2026-12-05). Amended by
  [ADR 0010](0010-a-build-name-travels-in-the-build-code-as-its-own-section.md) on 2026-12-05: a named
  build adds its name after the number, and the 120-character limit applies to the number.
- Date: 2026-12-05

## Context

A build code travels in a URL (see [ADR 0001](0001-the-build-lives-in-the-page-address-and-nowhere-else.md)),
so it has to be short, and a shared code must keep its meaning as the planner grows.

## Decision

A code is the mark `.` followed by one number in mixed radix, written in base64url
(`src/build/build-code.ts:13,142-149@1dea53c`). Every field is a digit with a radix of its own: a perk's
ranks plus one, a tree's Ultimate Perks plus one, the abilities a slot can take plus one
(`src/build/build-code.ts:41,51,63,79@1dea53c`). The fields follow the order of `src/data/`.

Decoding rebuilds the build through the commands of `Build` and accepts only a code that the result
writes back unchanged, so every build has exactly one code and every accepted code exactly one build
(`src/build/build-code.ts:151-176@1dea53c`). A code longer than 120 characters is refused
(`src/build/build-code.ts:15@1dea53c`).

The mark `.` is not in the base64url alphabet. A code without it was written by 1.0 and is read with the
layout of 1.0, where Mercurial Fervour's first rank counts as bought (`GRANTED_IN_1_0`,
`src/build/build-code.ts:19@1dea53c`). A layout that cannot keep today's codes needs another mark that
no earlier code can contain, such as `~`, with the older layouts still read.

## Considered

- **Writing ids and ranks as text.** The link would grow with every perk and ability, and a shared link
  should be short.

## Consequences

- Reordering or removing an entry of `src/data/`, and changing an ability's `granted`, changes what every
  shared code means. New entries go at the end of their file (`AGENTS.md:34-38@1dea53c`).
- The pinned codes in `src/build/build-code.test.ts` guard this, they are never changed to make a test
  pass (`src/build/build-code.test.ts@1dea53c`, `AGENTS.md:40-41@1dea53c`).
- A code is checked, not trusted: a hand-edited or truncated code is refused instead of opening a
  different build.

Not verified: the length of the text form against the mixed-radix form, it was not measured.

## Sources

- `src/build/build-code.ts:13-19,41-97,142-176@1dea53c`
- `src/build/build-code.test.ts@1dea53c`
- `docs/architecture.md:44-55@1dea53c`
- `AGENTS.md:34-41@1dea53c`

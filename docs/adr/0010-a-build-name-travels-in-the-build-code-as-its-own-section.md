# ADR 0010: A build name travels in the build code as its own section

- Status: Accepted (2026-12-05)
- Date: 2026-12-05

## Context

A planned build is shared as a link or a build code
([ADR 0001](0001-the-build-lives-in-the-page-address-and-nowhere-else.md)), and a player keeps several
of them, so a build needs a name that travels with it. The code is one mixed-radix number in which every
field is a digit with a radix of its own
([ADR 0003](0003-a-build-is-written-as-one-mixed-radix-number-with-a-leading-mark.md)), and a name is
free text, with no finite set of options for a digit. Every build has exactly one code, and the older
codes must keep opening.

## Decision

A named build's code adds a second `.` and the name after the number, `.<number>.<name>`, the name's
UTF-8 bytes in base64url without padding (`src/build/build-code.ts:19-21,142-157,205-208@ab2ad95`).
The number is written exactly as for the same build without a name, and the 120-character limit
applies to the number alone. The name section has its own limit of 320 characters, the base64url of
60 code points of four bytes each (`src/build/build-code.ts:22-25@ab2ad95`). Only the `.` codes have
a name section: a code of 1.0 opens without a name and refuses one
(`src/build/build-code.ts:210-222@ab2ad95`).

The name lives in `Build` (`src/build/build.ts:63,93-102@ab2ad95`) and has one spelling,
`normalizeBuildName`, at most 60 code points after NFC (`src/build/build.ts:38-56@b279124`). It
applies, in this order: every run of Unicode whitespace becomes one space, the control characters
(Cc only, a ZWJ emoji keeps its Cf joiner) are removed, the spaces they leave run together again,
then NFC, a trim, and a cap at 60 code points with a second trim. NFC comes after the control
characters. With NFC first, `e\u0000\u0301` keeps the control character between the letter and its
mark, so NFC cannot join them, removing it leaves a decomposed `e\u0301` that a second pass joins,
and the decoder would refuse a name the encoder wrote (`src/build/build.test.ts:282@b279124`,
`src/build/build-code.test.ts:169@b279124`). The decoder accepts a name section only when it is
non-empty, canonical unpadded base64url of valid UTF-8, and a name already in that spelling.
Anything else refuses the whole code, as a number in a second spelling does, so a named build too
has exactly one code (`src/build/build-code.ts:159-185@ab2ad95`). A build with only a name is not
empty, so the address carries it (`src/build/build.ts:300@ab2ad95`).

The page shows the name in a field above the screen tabs, in the title of the browser tab and in the
share panel (`src/planner/build-name-field.tsx:9-40@ab2ad95`, `src/app/app.tsx:26-27,40-42,63,114@ab2ad95`).

## Considered

- **A second address parameter for the name.** A copied build code would lose the name, and two
  parameters would have to be kept in step.
- **The name as a field of the number.** Free text has no finite radix, and every field after it would
  move as the name changes.
- **The name as percent-encoded text.** A `.` in a name would collide with the mark, and the code would
  leave the base64url alphabet the rest of it uses.
- **NFC as the first step**, as the first draft of these rules had it. The function is then not
  idempotent for a control character between a letter and its mark, see the Decision.
- **Repairing a name on decode** (trimming it, folding its spaces) instead of refusing it. One build
  would then have several codes, which ADR 0003 rules out.

## Consequences

- The number of a build is the same with and without a name, so the pinned codes and the codes of 1.0
  are untouched (`src/build/build-code.test.ts:141,154@ab2ad95`).
- A new field still goes into the number, never into the name section, and a later layout takes a new
  mark such as `~` (`AGENTS.md:43-48@ab2ad95`).
- Changing `normalizeBuildName` can turn away names that were shared before
  (`AGENTS.md:43-48@ab2ad95`).
- A name makes the code longer by four characters for every three UTF-8 bytes, up to 320 characters
  for 60 code points of four bytes each.
- It amends [ADR 0003](0003-a-build-is-written-as-one-mixed-radix-number-with-a-leading-mark.md): a
  code is the number, and for a named build the name after it.

Not verified: how the longest names look in the share panel and the tab title of every browser. The page
was checked in Chromium at a desktop width and at 375 pixels.

## Sources

- `src/build/build.ts:63,93-102,300@ab2ad95`
- `src/build/build.ts:38-56@b279124`
- `src/build/build-code.ts:19-25,142-185,205-222@ab2ad95`
- `src/build/build-code.test.ts:141,154,160,169@ab2ad95`
- `src/build/build-code.test.ts:169@b279124`
- `src/build/build.test.ts:239,267,275@ab2ad95`
- `src/build/build.test.ts:282@b279124`
- `src/planner/build-name-field.tsx:9-40@ab2ad95`
- `src/app/app.tsx:26-27,40-42,63,114@ab2ad95`
- `AGENTS.md:43-48@ab2ad95`
- `docs/architecture.md:57-61@ab2ad95`

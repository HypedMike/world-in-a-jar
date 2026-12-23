# Agent instructions

## Constants and interfaces have their own folders

Every module folder in `src/lib` (a domain such as `animal`, or a feature such as
`presentation/app/jar`) keeps constants in `constants/` and types and interfaces
in `interfaces/`, not next to the code that uses them. Name the files after the
concept or the module they belong to:

```
src/lib/animal/
  constants/species.ts     export const SPECIES = ["rabbit", "fox"] as const;
  interfaces/species.ts    export type Species = (typeof SPECIES)[number];
```

- **Interfaces:** every `interface` and `type`, including component props.
- **Constants:** fixed data named in `UPPER_CASE`, enums and enum-like objects
  such as `CellKind`. Functions, instances and scratch buffers are not constants.
- A type derived from a constant goes in `interfaces/` and imports the constant.
  If both would have the same name, name the type differently (`CellKindCode`).
- **Exception:** `src/lib/util` is exempt. Its types and constants stay in the
  same file as the code.
- A domain's `index.ts` re-exports them, so other domains can keep importing
  from the domain folder.

`src/testing/conventions.test.ts` enforces this (except for enum-like objects,
which it can't detect). Run `pnpm test` after changes and fix what it reports;
don't weaken the test to make it pass.

## Always add tests

Every change to the behaviour of the code comes with tests in the same turn,
without being asked.

- **New feature:** test the normal case and the edge cases (empty jar, zero,
  limits, invalid input).
- **Bug fix:** add a regression test that fails on the old code and passes on
  the new code. Run it against both.
- **Simulation rules:** use a seeded RNG so results are exact, and cover both
  the object model and the compact model, which must stay in agreement.
- **Where:** in the `test/` folder of the module, named after what is tested
  (`src/lib/jar/test/jar.test.ts`). Shared helpers go in `src/testing/helpers.ts`.
- Changes that don't affect behaviour (docs, comments, styling, pure
  refactors) don't need new tests, but the existing ones must still pass.

Run `pnpm test` and `pnpm typecheck` before finishing. Don't delete, skip or
weaken a test to make it pass. If something can't be tested, say so and why.

## Log important questions and answers

When a question and its answer are important, add an entry to
[docs/AI_LOG.md](docs/AI_LOG.md) in the same turn, without being asked. The log
is part of the coursework (Task 3): it shows what was asked and what was used.

### What is important

Log an exchange if at least one of these is true:

- It led to a decision about design, architecture, tools or conventions.
- It changed the behaviour of the simulation, or made a significant change to the code.
- It explained something about the model or its results (why something happens).
- It found or fixed a bug that wasn't trivial.
- The answer was wrong, or was rejected or corrected, and that taught us something.

Don't log syntax or language questions, commits, import or formatting fixes,
running commands, or a repeat of something already logged. If in doubt, leave
it out.

### Entry format

Add the entry at the end of the file. Don't number entries; refer to another
entry by its title. Don't name the assistant in entries; the line at the top of the
file covers it:

```markdown
## Short title

**Prompt:** the user's words, quoted. Shorten long ones and mark it "(summary)".

**Answer used:** what was answered and what was actually kept, including why.
Use **Output:** instead when the result is code.
```

### Rules

- Report only checks you really ran, with their real results.
- Don't rewrite or delete earlier entries. If a later answer replaces one, say
  so in the new entry.
- If a follow-up is on the same topic, add it to that topic's entry if it is the
  last one; otherwise start a new entry.
- Never log passwords, tokens or personal data.
- Tell the user in one line that you added the entry.

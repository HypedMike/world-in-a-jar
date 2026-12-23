# A Little Ecosystem in a Jar (B13)

An animated toy grid of rabbits and foxes whose populations change when you
tweak one rule. **A toy, not a model of real biology.**

## Run it

```bash
pnpm install
pnpm dev        # open the printed localhost URL
pnpm test       # unit tests (Vitest)
pnpm build      # type-check + production bundle in dist/
pnpm bench      # time the object model against the compact model
```

## The rules (one tick)

- **Rabbit:** moves to a random empty neighbour (N/E/S/W, walls at the edges).
  If it moved, with probability **birth rate** (default 0.2) it leaves a baby behind.
- **Fox:** eats a neighbouring rabbit if there is one (+4 energy); otherwise it
  moves to an empty cell and loses 1 energy. At 0 it dies. If it moved and has
  ≥ 10 energy, with probability **birth rate** (default 1) it splits in two.
- **Old age (every animal):** each animal gets its own **death age** when it
  is created: its species' **average age** (rabbit 40, fox 60 ticks) give or
  take up to **death randomness** ticks (default 5, one setting for all
  animals). Babies start at age 0. An animal that has taken that many turns
  dies at the start of its next turn.
- Animals act one at a time, in place, in the chosen **update order**.

All randomness comes from a seeded RNG (mulberry32), so a scenario
(jar snapshot + seed) always replays the same way. A snapshot stores each
animal's age but not its death age, which is drawn again from the seeded RNG
when the scenario is loaded, so changing the average age or randomness takes
effect on replay.

## Architecture (domain-driven design)

```
src/lib/
  animal/                 Animal (abstract) ← Rabbit, Fox; Species; Traits; AnimalFactory
  jar/                    Jar (aggregate root), Position (value object), Population, JarSnapshot,
                          Scenario (starting state), ScenarioGenerator, JarTextFormat
  ecosystem/              Ecosystem (domain service: one tick), UpdateOrder (strategies)
  compact/                the same rules with no object per animal: CompactJar (typed arrays),
                          RabbitRules / FoxRules (one shared object per species), CompactEcosystem
  util/                   Random (port) + pick / shuffle / chance, and Mulberry32 (the seeded RNG)
  application/            use cases: Simulation (play/replay), CompactSimulation, history + CSV
  presentation/
    app/                  the React UI: main.tsx (composition root), PresetScenarios, App, Tabs, ThemePicker
                          (light/dark), CSS, and one folder per feature: jar/ (panel, canvas,
                          renderer, starting states), compare/ (two runs on one
                          chart), charts/, perf/ (Monitor tab), controls/ (form fields)
    simulation/           runs the simulation and sends frames to the UI, on the page's thread
                          or in a Web Worker (worker/)
                          (each folder keeps its unit tests in its own test/ folder)
src/testing/              helpers shared by the tests (build a jar from text rows, one tick)
docs/                     write-up material for the report
```

The model folders (`animal`, `jar`, `ecosystem`) have no DOM, storage or
`Math.random`, and import nothing from `application` or `presentation`.
Dependencies point inwards: `presentation → application → model → util`. The
model uses only the `Random` port from `util`; the concrete generator,
`Mulberry32`, is passed in from outside (tests may import it).

[docs/domains.md](docs/domains.md) is a guide to each domain: what it does,
its main pieces and what it depends on.

**Animal hierarchy.** `Animal` holds what every animal shares: its `position`,
its `birthRate`, and the `act(jar, random)` / `clone()` contract. `Rabbit` and
`Fox` decide how they move, eat and when they may breed (`Fox` adds `energy`,
`energyGain`, `birthEnergy`). Species traits are applied when a scenario is
turned into a jar, so the same scenario can be replayed with different rules.

**Adding a species:** add it to `animal/constants/species.ts`, subclass `Animal`, give it traits
in `Traits.ts`, a case in `AnimalFactory`, and a colour in `JarRenderer`.

## How the brief maps to the code

| Task | Where |
| --- | --- |
| 1. Grid with two populations, one parameter, replay a start | `lib/animal`, `lib/ecosystem`, `lib/application/Simulation.ts`, "The jar" panel |
| 2. Same start, two parameter values, plotted | "Compare two runs" panel, `lib/presentation/app/compare` |
| 2. Hand-worked update | `docs/hand-worked-update.md`, `src/lib/ecosystem/test/ecosystem.test.ts` |
| 2. Result that depends on update order | `docs/update-order.md`, `lib/ecosystem/UpdateOrder.ts` |
| 3. AI prompts and checks | `docs/AI_LOG.md` |

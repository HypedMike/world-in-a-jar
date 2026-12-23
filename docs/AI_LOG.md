# AI prompts and how the output was used (Task 3)

Add one entry per prompt as you go. Record what you kept and what you changed,
not only the prompt.

## Developer note

This was an "auto generated" logs list made by the AI. I retouched it to group up some prompts that made more sense together and removed some prompts that were useless. I used a lot the AI to test different directions to take that would otherwise be very time consuming to develop by hand.

Assistants used: Claude Sonnet 5.5 and Gemma 4 (Through Ollama and OpenCode) for coding and Opus 5.5 for reasoning and brainstorming, December 2026.

# Log starts

---

## Planning the project (many iterations)

**Prompt (summary):** Pasted the B13 brief and asked to brainstorm about its implementation.

**Answer used:** A rabbits-and-foxes grid; a seeded RNG so replays are exact;
a pure `step(grid, params, rng)` function; saved starting states; a comparison
chart; update order as a setting, to give a result that depends on update order.

## Choosing a language/framework

**Prompt:** "What frameworks and technologies do you suggest? I was considering a backend in Rust and a FE in React using Tauri"

**Answer used:** TypeScript + Vite + canvas. Rust + egui suggested as an alternative if concurrency or language
features are required.

## Scaffolding the project

**Prompt:** "Can you scaffold the project?"

**Output:** Vite + TypeScript project with a functional core (`src/sim/*`),
UI and tests. (Replaced by the DDD structure in
"Restructuring with domain-driven design".)

## Restructuring with domain-driven design

**Prompt:** "I don't like how you organized the whole project. First of all it
should be domain driven design. Second, create an animal domain with all the
possible animals: an Animal abstract class and Rabbit and Fox concrete classes.
Animal should have the birth rate and all the other common factors."

**Output:** `src/domain` (animal, jar, ecosystem, scenario, shared),
`src/application`, `src/infrastructure`, `src/presentation`. `Animal` is
abstract with `position`, `birthRate`, `act()`, `clone()`; `Rabbit` and `Fox`
implement the rules. Fox gained a `birthRate` too (default 1 = always splits
when it has enough energy, the old behaviour). Energy stays on `Fox` only,
because rabbits have no energy in these rules.

**Prompt:** "In an actual domain driven design, everything is a domain. Change
the domain folder name with lib. Inside put also application, infrastructure
and presentation."

**Output:** `src/domain` renamed to `src/lib`; `application`,
`infrastructure` and `presentation` moved inside it. Tests moved to
`tests/lib` to match. No code changes beyond import paths.

## Lifespan: average age, death randomness, death age

**Prompts:** "Is lifespan something that is taken into account in the
ecosystem? If so, shouldn't it be in the animal class?", then "yes, implement
it", "also make it configurable from the UI", and finally "do not use maxAge
but use average age and death age. When a class is instantiated create a
deathAge number which is the averageAge oscillating between x and -x. x is a
death randomness number that can be set from the UI for all the available
animals."

**Answer used:** There was no lifespan: rabbits died only when eaten, foxes
only when starving. It belongs in `Animal`, because it applies to every
species, like birth rate. The final design:

- `averageAge` and `deathRandomness` are traits of each species
  (`AnimalTraits`); defaults: rabbit 40, fox 60, randomness 5.
- Each animal draws its own `deathAge` in the `Animal` constructor:
  `averageAge` plus a whole number from -x to +x (at least 1), from the run's
  seeded RNG, so replays stay exact. With x = 0 no random number is used.
- `Animal.act` is now a template method: it ends the animal's life once it
  has taken `deathAge` turns, otherwise adds 1 to `age` and calls the species'
  `behave`. Rabbit and Fox only implement `behave`.
- `age` is saved in snapshots and scenarios (older saves load with age 0);
  `deathAge` is not saved and is drawn again on load.
- UI: an average age input for each species, and one death randomness input
  that sets the same value for all species. The comparison runs use them too.

**Changed by me:** renamed various fields to make them more specific to the project.

## Spawning animals at random ticks and positions

This was a test and was removed later.

**Prompt:** "add the chance to spawn an animal category in a random tick in a
random position and make it editable from the UI"

**Answer used:** A new domain service, `Spawning` (in `ecosystem/`), applied
by `Ecosystem` once per tick after every animal has acted. Each species has
its own spawn chance per tick; on success one newborn of that species (age 0,
its own death age) appears in a random empty cell, and nothing appears if the
jar is full. Arrivals act from the next tick, like babies. A spawned fox gets
floor(birthEnergy / 2) = 5 energy, the least a fox baby can be born with.
The chances are part of `SimulationSettings` (not animal traits, because
arriving is not something an animal does), default 0 for both species.
UI: a spawn chance input (0–1) for each species; the comparison runs use them
too. The jar no longer auto-pauses when empty if a spawn chance is above 0.

This removes the "extinction is permanent (no immigration)" limit noted
earlier.

## A guide to each domain

**Prompt:** "write in the docs a guide for each domain and what it does"

**Output:** `docs/domains.md`: for each of the eight domains, what it does,
its main pieces (with their DDD role: entity, value object, aggregate root,
domain service, port, adapter, use case) and what it depends on. It ends with
how one tick flows through the domains. Linked from the README.

## Showing CPU and memory use

**Prompt:** "can you add a way to visualize memory consumption and cpu?"

**Answer used:** a "Performance" panel. A web page can't read the computer's
CPU usage, so it shows what the page can measure: the share of each second
the main thread spent on the simulation and on rendering (React + canvas),
the time per tick, ticks and frames per second, and the JS heap
(`performance.memory`, Chromium browsers only; others show "n/a"). Charts
cover the last 60 seconds. `PerfMonitor` (`presentation/perf/`) does the
timing and sampling. It's created in `main.tsx` and passed down like the
other dependencies. To time rendering, the play loop renders with
`flushSync`, and `JarCanvas` draws in a layout effect, so the canvas draw is
inside the timed block.

**Validation:** I checked online if it was actually possible to see the CPU and memory from the NodeJS runtime and I found it was very dependent on the browser (considering this was a client side only project).

## Settings and monitor as tabs next to the jar

**Prompt:** "the simulation settings and the monitor should mutually exclusive
in a tab system so that i can switch between them right next to the simulation"

**Output:** the column next to the jar has two tabs, **Settings** and
**Monitor**, and only one is shown at a time. The separate Performance panel
is gone: its content is the Monitor tab (`PerfView`). Speed, play, step,
replay and the counts sit below the tabs and stay visible in both. `Tabs`
follows the WAI-ARIA tabs pattern (roles, `aria-selected`, arrow keys,
Home, End). The monitor now starts in `App`, so it keeps sampling while its
tab is hidden and has a history when opened.

**Bug caught on the way:** the birth slider's commit listener was attached
once by `JarPanel`. Once the Settings tab could unmount, the slider would
come back without a listener and stop replaying the jar. The slider is now
its own component (`RangeField`), which attaches the listener on each mount.

## Running the simulation in a Web Worker

**Prompt:** "Move the simulation into a Web Worker. With 1–4 done, ticks would
still take tens of ms on this jar. A worker keeps that work off the UI
thread, and it can send back a small color buffer each frame for the pixel
draw from #2."

**Output:** the live jar now runs in a module worker
(`presentation/worker/`). `SimulationHost` owns the `Simulation` in the
worker and answers `load`, `advance` and `snapshot` requests. After each load
or advance it sends a frame: the tick, the population samples the page hasn't
seen yet, and the jar as one byte per cell (rabbit, fox, tired fox, empty).
The buffer is transferred, not copied. `SimulationClient` is the page's
side. It numbers each run and drops frames from a run that was replaced
(replay, new start, new settings). The play loop asks for at most 10 ticks at
a time and waits for the answer before asking again, so a slow jar plays
slower but never queues work. `JarRenderer` now draws from the cell buffer in
both modes. "Save current grid as start" asks the worker for a snapshot. The
Monitor shows the simulation time measured in the worker. The comparison
(task 2) still runs on the main thread.

## Showing the worker's heap in the Monitor

**Prompt:** "does the monitor check the main thread or the worker heap
usage?", then "yes, show a worker heap"

**Answer used:** the memory chart only showed the page's heap. A worker has
no `performance.memory` (checked in Chromium 153), so the page can't simply
ask the worker for it. Instead the page calls
`performance.measureUserAgentSpecificMemory()`, which reports memory for the
page and its workers. `WorkerHeapProbe` adds up the entries that belong only
to the worker. It asks again 1 s after each answer, and stops for good if
the browser refuses. That API needs cross-origin isolation, so `vite.config.ts`
now sends `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp` from `dev` and `preview`. The
page loads nothing from other origins, so nothing breaks. Any future host
must send the same headers, or the worker's heap shows "n/a". The memory
chart now has two lines, Page and Worker (simulation). The stats show
"Page heap" and "Worker heap", and the worker shows "measuring…" until its
first reading. `LineChart` can now leave gaps (`null` values), so the worker
line starts at its first reading instead of at 0.

## Code responsability splitting

**Prompt:** "write in the agents rules that constants and interfaces should have
their own folder, take example from the animal folder", then "enforce this rule".

**Output:** the rule is in `AGENTS.md`. All interfaces, types, constants and
enums in `src/lib` moved into `interfaces/` and `constants/` folders next to
their modules. The type of `CellKind`'s values is now `CellKindCode`, because it
can't share a name with the constant in another file. `STRATEGIES` and
`CELL_PIXELS` were renamed to `strategies` and `cellPixels`: they are built from
functions, so they stay where they are. New test
`src/testing/conventions.test.ts` fails on a misplaced declaration.

**Prompt:** "the random part should be in a util folder that does not need to
reflect that rule"

**Output:** `lib/shared` and `lib/random` merged into `lib/util` (`Random.ts`,
`Mulberry32.ts`), with the interfaces back in the same file as their functions.
`util` is exempt from the `constants/` and `interfaces/` folder rule, both in
`AGENTS.md` and in the conventions test.

**Prompt:** "why is this inside the worker?" about `InProcessSimulationClient`,
then "but that is also used in the page only (no worker)".

**Output:** the folder is now `presentation/simulation/`, because its code also
runs the simulation without a worker (the **Page thread** setting). Only
`WorkerSimulationClient` (moved to its own file) and `simulation.worker.ts` are
in `simulation/worker/`.

**Follow-up (2026-12-20):** "i don't understand why the canvas is still laggy
even if it says 117 frames per s". Answer: the Monitor's frames count screen
refreshes, not canvas redraws. When the simulation falls behind, the play loop
asks for up to `MAX_BATCH` = 10 ticks at once and only the last one is drawn.
This corrects the answers above, where 60 fps was taken to mean a smooth jar.
Checked in headless Chromium, World jar, worker, speed 30: 26–31 ticks/s but
only 16, 4 and 3 canvas updates/s in three 3 s windows (State jar: 30 and 30).
No code changed.

**Follow-up (2026-12-20):** "it still lags even with maxbact to 1". The file on
disk still had `MAX_BATCH = 10`, so it was measured with 1 in a copy of the
project (headless Chromium, speed 30, 3 s windows). World jar: about 17 canvas
redraws/s both with the worker and on the page thread, since a tick takes over
30 ms; page frames 60 against 17–20. So the worker keeps the page responsive but
does not make the jar smoother. State jar: only 22–23 redraws/s, because the
play loop caps `carry` at `MAX_BATCH` and loses the fraction above 1. No project
code changed.

## Charts drawn with Recharts

**Prompt:** "use recharts for all the charts"

**Output:** the hand-written SVG chart is replaced by Recharts inside the same
`LineChart` component, so all three charts (population, CPU, memory) changed
together. New hover tooltip. Recharts was too slow for long runs, so the new
`pickRows` thins the data first, keeping the lowest and highest points of each
stretch. Trade-offs: a new dependency (the JavaScript bundle is now 665 kB,
196 kB gzipped, and Vite warns about its size) and `jsdom` for the chart tests,
because Recharts draws nothing with `renderToString`.

## Perfomance monitoring

**Prompt:** "What are the objects built on the page (and not in the worker) that
creates this chart graph" (with a screenshot of the Monitor's memory chart)

**Answer used:** the sawtooth is short-lived objects piling up until garbage
collection, mostly made by redrawing the charts themselves (Recharts and the
libraries it uses), not by the jar's data. Because `PerfView` is redrawn with
every frame, the CPU and memory charts are rebuilt each frame although their
data changes once a second. No code changed.

**Prompt:** "add the possibility to run the simulation on the same thread (not a
separate worker)"

**Output:** a **Run the simulation on** setting: _Background worker_ (default) or
_Page thread_. It reuses `InProcessSimulationClient`, until now only used by
tests, with the same `SimulationHost` as the worker. Switching replays the same
start from tick 0. `dispose` now frees the simulation and the client can be used
again, so the worker is terminated while it isn't in use and doesn't distort the
memory readings. On the page thread, slow ticks freeze the controls.

**Prompt:** "why at 35 ticks it's laggt both if i use a background worker and if
i use the main trhead?" (read as the speed slider at 35 ticks/s)

**Answer used:** uneven pacing, not load. The play loop advances on screen
refreshes, and 60 refreshes per second don't divide evenly by 35, so some frames
stay on screen for one refresh and others for two. This happens in either mode.
30 ticks/s is even. No code changed.

**Follow-up (2026-12-20):** "my intention is to show how the perfomance improve
if you use a worker". Answer: show it with the World jar and compare frames per
second (the numbers above: 60 with the worker, 7 on the page thread, both at
about 33 ticks/s). The worker keeps the page responsive; it does not make a
tick faster. No new checks.

**Prompt:** "Memory use and per-frame work grow without limit. The full history
is kept twice, once in the host and once in the client. On every frame,
speciesSeries and pickRows read through all of it. [...] Downsampling as samples
arrive, or capping the history, would fix it. downsample as samples arrive"
(summary)

**Output:** This fixes the fourth bug from
"Reviewing the project for bugs and improvements". I chose downsampling over a
cap so the chart still shows the whole run.

**Prompt:** "summarize crashes on long runs. It spreads the whole history into
Math.max (PopulationHistory.ts:12). I tested it: a 300,000-tick history throws
RangeError: Maximum call stack size exceeded. A plain loop fixes it. fix this"

**Output:** This fixes the first bug from
"Reviewing the project for bugs and improvements". In `summarize`,
`Math.max(...history.map(...))` became a plain loop that keeps the largest
value. Spreading passes every sample as a separate argument, and the engine has
a limit on how many arguments a call can take. A regression test in
`src/lib/application/test/simulation.test.ts` builds a 300,000-tick history and
checks `peak`, `final` and `extinctAt`. `historiesToCsv` still spreads, but only
over the list of runs, which stays short.

- New `HistoryDownsampler` (`presentation/simulation`). Ticks are grouped into
  buckets of `width` ticks, and a bucket keeps only each species' lowest and
  highest sample. When there are more than `MAX_HISTORY_BUCKETS` (256), it merges
  neighbours in pairs and doubles `width`. Merging is exact, because the low of
  two buckets is the lower of their lows. So a short run (up to 256 ticks) is
  kept sample for sample, a long run keeps every stretch's real peak and crash,
  and memory stays bounded. The first and latest samples are always kept, and
  the latest is always last.
- `SimulationClient` adds incoming samples to it. `SimulationFrame.history` is
  now the downsampled list (at most about 4 × 256 samples), so `speciesSeries`
  and `pickRows` do the same work at tick 300,000 as at tick 300.
- The host no longer keeps a second full history. `Simulation` and
  `CompactSimulation` take an optional `{ keepHistory: false }`, which keeps only
  the latest sample. The host collects each tick's sample as it runs and sends
  them. The default is unchanged, so `summarize`, the tests and the experiments
  still get the full history.
- Downsampled samples skip ticks, so `LineChart` takes an optional `x` (one x per
  value) and `JarPanel` passes the sample ticks. The x axis still shows real
  ticks.

## A second, compact model with no object per animal

**Prompt:** "would it be possibile to simplify the allocation by not creating
one animal for each pixel but containing chunks of them in one unique object?",
then "can you implement this as a whole seprate model? so that i can confront
the two ways" and "i meant the recommanded option".

**Answer used:** of the options given (typed arrays per field with one shared
object per species; spatial chunks; a smaller clean-up of the object model),
the first was recommended and built as a separate domain, `src/lib/compact`.
`CompactJar` keeps `species`, `age`, `deathAge`, `energy` and `actedAt` as
typed arrays indexed by cell, so an animal is a cell index. `RabbitRules` and
`FoxRules` are one shared object per species (flyweight). `CompactEcosystem`
replaces the object identity check with `actedAt`: an animal acts only if its
starting cell still holds an animal that has not acted or been born this tick.
`CompactSimulation` (in `application`) is the matching use case. The app has a
new **Settings → Model** select, and the worker's `load` request says which
model to run. The object model was not changed. Spatial chunks were not built:
on their own they don't remove the per-animal objects.

**Output:** `src/lib/compact/`, `src/lib/application/CompactSimulation.ts`,
`encodeCompactCells` in `presentation/simulation/JarCells.ts`, the model
setting in the UI and protocol, `compact/test/compact.test.ts`,
`compact/test/models.perf.test.ts` (`pnpm bench`), and docs in
`docs/domains.md` and `README.md`.

# Guide to the domains

The code is in `src/lib/`. Each folder is one domain with one job. This guide
covers what each domain does, its main pieces and what it depends on.

There are three kinds of domain:

- **The model** (`animal`, `jar`, `ecosystem`) holds the rules of the toy
  world. It is plain TypeScript. It knows nothing about the browser, storage or
  a particular random number generator.
- **The compact model** (`compact`) is a second way to store the same world,
  with no object per animal, so the two can be compared. It follows the
  same rules and reuses the model's types (traits, snapshots, update
  orders).
- **The outer layers** (`application`, `presentation`) use the model.
  `application` turns the rules into things a user can do, and `presentation`
  is the web page.

`util` sits below them all and holds the random number code.

Dependencies point inwards: the outer layers import the model, and the model
never imports the outer layers.

```
presentation ──► application ──► ecosystem ──► jar ◄──► animal
      │               │                         ▲         ▲
      │               └──────► compact ─────────┴─────────┘
      │                           │
      └─────────────────► util ◄──┘
```

Not drawn: `animal`, `jar`, `ecosystem` and `application` also use `util`,
`compact` uses the `UpdateOrder` type from `ecosystem`, and `presentation` also
uses the model and `compact` directly.

---

## animal: the animals and their rules

**What it does:** defines what an animal is and how each species behaves on
its turn.

| Piece | Kind | What it does |
| --- | --- | --- |
| `Animal` | abstract class (entity) | What every animal shares: position, age, birth rate, average age, death randomness and its own death age. Its `act()` runs one turn: an animal that has taken `deathAge` turns dies of old age; otherwise it gets one turn older and calls the species' `behave()`. |
| `Rabbit` | class | Moves to a random empty neighbouring cell. If it moved, it may (birth rate) leave a baby behind. Dies only when eaten or of old age. |
| `Fox` | class | Eats a neighbouring rabbit if there is one (+energy). Otherwise it moves and loses 1 energy, and at 0 energy it starves. With enough energy it may split, sharing its energy with the baby. |
| `Species` | list | Every kind of animal: `rabbit`, `fox`. |
| `Traits` | value objects | The tweakable rules for each species: birth rate, average age, death randomness, and for foxes energy gain and breeding energy. `DEFAULT_TRAITS` holds the defaults. |
| `AnimalFactory` | factory | Builds an animal of any species from saved state (`create`) or as a newborn (`createNewborn`). It also turns an animal back into saved state (`stateOf`). |

**Death age:** when an animal is created it draws its own death age:
average age plus or minus up to the death randomness, and at least 1. The
draw uses the run's seeded random numbers, so a replay gives the same death
ages.

**Depends on:** `jar` (an animal acts on the jar) and `util` (randomness).

**Adding a species** takes a change in several domains:

1. **animal:** add it to `SPECIES` (`constants/species.ts`), write a subclass of
   `Animal`, give it traits (`interfaces/traits.ts` and `constants/traits.ts`)
   and add its cases to `AnimalFactory`. If foxes eat it, update `Fox.eats`.
2. **jar:** give it a character in `JarTextFormat`.
3. **compact:** add its code to `CellCode` and `SPECIES_CODE`, write its
   `SpeciesRules`, register them in `CompactEcosystem` and add its cases to
   `CompactJar`'s snapshot methods. If foxes eat it, update `FoxRules`.
4. **application:** include it in `withDeathRandomness`.
5. **presentation:** add a `CellKind`, encode it in `JarCells` for both models,
   and give it colours in `jar/constants/jarRenderer.ts` and a shape in
   `JarRenderer`.

The population counts, the charts and the average age fields read `SPECIES`, so
they pick it up on their own.

---

## jar: the grid and its starting states

**What it does:** holds the animals in a bounded grid and keeps track of who
is where. Every change to where an animal is goes through the jar. It also
describes where a run starts (a scenario), so it can be replayed exactly.

| Piece | Kind | What it does |
| --- | --- | --- |
| `Jar` | aggregate root | A width × height grid with walls at the edges (no wrap-around) and at most one animal per cell. It answers questions about the grid (`neighbours`, `emptyNeighbours`, `emptyCells`, `animals`, `population`). It has commands to change it (`place`, `move`, `remove`) and keeps each animal's `position` in step with its cell. It also keeps running counts of animals per species, so `population()` doesn't walk every cell (this matters on the 1000×1000 jar). It can make a deep copy (`clone`) and convert to and from a snapshot. |
| `Position` | value object | One cell (x, y). It never changes and is compared by value. |
| `Population` | value object | How many animals of each species there are. |
| `JarSnapshot` | plain data | A picture of the jar that can be saved as JSON. It stores each animal's species, energy and age, but not its traits, so the same snapshot can be replayed with different rules. It doesn't store death ages either: they are drawn again when the snapshot is loaded. |
| `Scenario` | value object | A name, a jar snapshot, a seed and how to draw it (`visualizationType`: a shape per animal, or one pixel per cell for big jars). With the same settings, a scenario always replays the same way. |
| `populateJar` | function | Turns a scenario into a live jar using the current traits, and draws death ages from the run's random numbers. |
| `ScenarioGenerator` | domain service | Makes a random starting state from a size, densities and a seed. It uses its own random stream, separate from the run's. |
| `JarTextFormat` | functions | Writes a jar snapshot as short text (`.` empty, `r` rabbit, `1`–`9` or `f` a fox) and reads it back. It's used in tests and hand-worked examples. |

**Depends on:** `animal` and `util` (randomness, for scenarios). The jar
holds animals and uses `AnimalFactory` for snapshots and scenarios. `animal`
also depends on `jar`, because an animal acts on the jar.
These are the only two domains that depend on each other.

---

## ecosystem: one tick of time

**What it does:** moves the world forward one tick.

| Piece | Kind | What it does |
| --- | --- | --- |
| `Ecosystem` | domain service | `advance(jar, random)` runs one tick on the jar in place: every animal present at the start gets one turn in the chosen update order, as long as it is still alive when its turn comes. `tick(jar, random)` does the same on a copy and never changes the jar it was given. `Simulation` uses `advance`, so a run does not copy every animal on every tick. |
| `UpdateOrder` | strategies | The order in which animals act: row by row, shuffled every tick, rabbits first or foxes first. Animals act one at a time and see what earlier ones did, so the order changes the results (see [update-order.md](update-order.md)). |

**Rules about time:** babies don't act in the tick they are born. An animal eaten earlier in a tick doesn't get its turn.

**Depends on:** `animal`, `jar`, `util`.

---

## compact: the same world without an object per animal

**What it does:** runs the same rules as `animal` + `jar` +
`ecosystem`, but stores the animals differently, so the two ways can be
compared. In the object model every animal is an object, and every animal
copies its species' traits. In the compact model the jar keeps one typed
array per animal field, with one slot per cell, and an animal is just the
index of its cell. Each species is one shared object that holds its traits and
its behaviour (the flyweight pattern).

| Piece | Kind | What it does |
| --- | --- | --- |
| `CompactJar` | aggregate root | The grid as typed arrays: `species` (a `CellCode` per cell: empty, rabbit or fox), `age`, `deathAge`, `energy` and `actedAt`. `place`, `move` and `remove` keep the population counts right, `neighbours` and `emptyNeighbours` write N, E, S, W cell indices into a reused array, and `clone` is a few array copies. It reads and writes the same `JarSnapshot` as `Jar`, and draws death ages in the same order. |
| `RabbitRules`, `FoxRules` | flyweights (`SpeciesRules`) | One object per species, holding its traits. `behave(jar, cell, random)` is the species' turn, written to use the random numbers exactly as `Rabbit` and `Fox` do. |
| `CompactEcosystem` | domain service | `advance` and `tick`, like `Ecosystem`. |
| `fillActingOrder` | function | The four update orders, written into a reused `Int32Array` of cell indices. "Shuffled" shuffles the same way as `shuffle` in `util`. |

**How it stays the same as the object model.** Without objects there is no
animal identity to check, so the turn order is the list of cells that were
occupied when the tick began. A cell's turn is skipped if the cell is now
empty (its animal was eaten or starved) or if its animal already acted or was
born this tick (`actedAt` holds the tick, and moves with the animal). An
animal only leaves its cell on its own turn, so an animal that hasn't acted
yet is always still in its starting cell. The tests in
`compact/test/compact.test.ts` check that both models give the same history
and the same final jar, for every update order and several sets of traits.
This holds for whole-number ages, which is all the app accepts. The compact
model stores death ages as whole numbers, so an average age with decimals, such
as 10.5, can give a different run.

**What it costs.** A tick creates no objects, and loading a jar creates none
either. But the species rules work on numbers (`energy[cell] -= 1`) instead
of an animal (`this.energy -= 1`), so they are harder to read. Adding a field
means adding an array. The memory depends on the jar's size, not on the number
of animals: 17 bytes per cell for the arrays, plus 4 for the reused turn order.

**Compare them:** in the app, **Settings → Model** switches between the two,
and the Monitor tab shows their CPU time and worker memory. `pnpm bench` times
both models on the State and World jars. It understates the compact model's
speed; [compact-performance.md](compact-performance.md) explains why, and why
compact is faster.

**Depends on:** `animal` (traits, species, `Animal.drawDeathAge`), `jar`
(snapshots and population types), `ecosystem` (the `UpdateOrder` type) and
`util`.

---

## util: randomness

**What it does:** gives the model one way to get random numbers, so that
every run can be replayed.

| Piece | Kind | What it does |
| --- | --- | --- |
| `Random` | port (interface) | `next()` returns a number in [0, 1). The model never calls `Math.random()`. |
| `RandomFactory` | type | Makes a seeded `Random` from a seed. |
| `pick`, `pickIndex`, `shuffle`, `chance`, `integerBetween` | helpers | Common random choices. `pickIndex` gives the index `pick` would use, for the compact model's arrays. `chance` and `integerBetween` use no random number when the outcome is certain. That way a setting of 0 doesn't shift every later random number. |
| `Mulberry32` | adapter | A small, fast, seeded random number generator that implements `Random`. `mulberry32` is the matching `RandomFactory`. The model never imports it. |

**Depends on:** nothing.

---

## application: what the user can do

**What it does:** the use cases. It combines the model into the actions the
page offers, without knowing about the page itself.

| Piece | Kind | What it does |
| --- | --- | --- |
| `Simulation` | use case | Runs a scenario tick by tick and records the population after each tick. `replay()` goes back to the exact start, with the random numbers reseeded. With the option `keepHistory: false` it keeps only the latest sample, so memory stays flat on long runs. |
| `CompactSimulation` | use case | The same as `Simulation`, run on the compact model. With the same scenario and settings it records the same history. It takes the same options. |
| `SimulationSettings` | value object | Everything that defines the rules of a run: species traits and update order. Helpers return a changed copy: `withRabbitBirthRate`, `withAverageAge`, `withDeathRandomness`. |
| `PopulationHistory` | data + functions | A list of population samples, each with its tick: one per tick by default. `summarize` gives the final count, the peak and the tick each species died out. `historiesToCsv` exports runs as CSV. |

**Depends on:** the model domains, and on `RandomFactory` rather than a
specific generator. The generator is passed in by `presentation`.

---

## presentation: the web page

**What it does:** shows the simulation and turns clicks into use cases. It is
a React app.

Everything the user sees lives in `app/`, grouped by feature; the
simulation code sits beside it in `simulation/`. Each folder keeps its tests in `test/`.

```
presentation/
  app/          main.tsx, App, Tabs, ThemePicker, theme, style.css
    constants/  presetScenarios, theme
    jar/        JarPanel, JarSettings, PlaybackControls, JarCanvas, JarRenderer, StartSelect, useScenarios
    compare/    ComparePanel, ComparisonTable, useComparison
    charts/     LineChart, pickRows
    perf/       PerfMonitor, PerfView, WorkerHeapProbe
    controls/   NumberField, RangeField, OrderOptions, useNativeChange
  simulation/   SimulationClient, SimulationHost, HistoryDownsampler, JarCells
    interfaces/ protocol (the messages between page and worker), ...
    worker/     WorkerSimulationClient, simulation.worker
```

The feature folders also have their own `constants/` and `interfaces/`, not
shown here.

| Piece | Kind | What it does |
| --- | --- | --- |
| `main.tsx` | composition root | Creates the concrete parts (seeded generator, presets, one simulation client per thread, two more for the comparison) and passes them to `App` as props. Apart from the worker entry (`simulation/worker/simulation.worker.ts`), which picks the generator for its own thread, it's the only file that knows which adapters are used. |
| `PRESET_SCENARIOS` | data | The built-in starting states: four generated jars (town, city, state, world) and the 3×1 hand-worked example. The generated ones are built with `ScenarioGenerator` and Mulberry32 from a fixed seed; the hand-worked one is written as text and read by `JarTextFormat`. |
| `App` | component | The page. Holds the settings, the selected starting state, and which thread and model the simulation uses. |
| `JarPanel` | component | Task 1: the jar and, next to it, two tabs: **Settings** (starting state, birth chance, average ages, death randomness, update order, whether the simulation runs in the worker or on the page thread, and which model it runs on) and **Monitor**. Below the tabs, always visible: speed, play, step, replay and the counts. Then the live chart. Runs the play loop (`requestAnimationFrame`), which asks the simulation worker for ticks at the chosen speed and waits for each answer before asking again. Shows the latest frame. A new start or new settings replays from tick 0. If the simulation fails, it stops playing and shows the reason until the next frame arrives; Replay starts the run again. |
| `ComparePanel` | component | Task 2: replays the selected start twice, with two rabbit birth chances and the same other rules, and plots both runs on one chart (run B dashed) above a `ComparisonTable`. `useComparison` runs them for 250 ticks, each in its own worker, on the compact model because it is faster and gives the same run. The workers stop when the runs end. Changing the start or a shared rule cancels the runs and clears the result. While they run, their memory counts towards "Worker heap" in the Monitor. |
| `JarSettings` | component | The content of the **Settings** tab: starting state and rules. Stateless: it reports every change to `JarPanel`. |
| `PlaybackControls` | component | Speed, play, step, replay and the counts, below the tabs. Stateless. |
| `JarCanvas` | component | Draws the latest frame with `JarRenderer` when a new frame arrives and when the window is resized. |
| `LineChart` | component | The line chart behind every chart in the app, drawn with [Recharts](https://recharts.org), with a legend and a hover tooltip. `speciesSeries` turns a history into one line per species. `pickRows` thins a long history before drawing, keeping peaks and crashes. |
| `Tabs` | component | Shows one panel at a time, with keyboard support (arrow keys, Home, End). Next to the jar it switches between **Settings** and **Monitor**. |
| `ThemePicker` | component | In the header: **System**, **Light** or **Dark**. `useTheme` (in `theme.ts`) sets `data-theme` on `<html>` and remembers the choice in `localStorage`. A small script in `index.html` applies the saved theme before the first paint. All colours are CSS variables in `style.css`, including the chart lines. The jar canvas keeps its dark soil in both themes. |
| `PerfView` | component | The Monitor tab: CPU and memory over the last minute, as counts and a chart of each. |
| `PerfMonitor` | `app/perf/` | Times the work the page does (simulation ticks, React render + canvas draw) and samples it once a second with the frame rate and the JS heap size. Browsers don't expose the computer's CPU usage, so "CPU" is the share of each second spent on that work. The live jar's simulation time is measured in the worker and sent back with each frame. The page's heap size comes from `performance.memory`, and the worker's from `WorkerHeapProbe`. Only Chromium browsers have either. |
| `WorkerHeapProbe` | `app/perf/` | Measures the simulation worker's heap. A worker can't read its own, so the page calls `performance.measureUserAgentSpecificMemory()` and keeps the memory that belongs only to the worker. This needs a cross-origin isolated page: the COOP/COEP headers in `vite.config.ts`, for both `dev` and `preview`. Chromium answers after its next garbage collection, so the first reading can take about 20 s on an idle page. |
| `NumberField`, `RangeField`, `StartSelect`, `OrderOptions` | components | Form controls. `NumberField` only accepts a value in range and puts back the current one otherwise. |
| `useScenarios` | hook | The built-in starting states (presets), and which one is selected. |
| `useNativeChange` | hook | Listens to the browser's own `change` event, which fires when a value is committed (slider released, Enter, blur). React's `onChange` fires on every keystroke, and the jar should only replay once. |
| `JarRenderer` | view | Draws a jar's cells (`JarView`) on a canvas: rabbits as cream dots, foxes as orange squares (darker when low on energy), or one pixel per cell. |
| `SimulationHost` | `simulation/` | Runs in the Web Worker or on the page's thread: owns the live `Simulation` or `CompactSimulation` (the `load` request says which model) and answers `load` and `advance` requests. After a load or advance it replies with a frame: the tick, the new population samples and the jar as one byte per cell (`JarCells`), transferred rather than copied. A request that fails gets an "error" reply instead. It runs the simulation with `keepHistory: false`, because the page keeps the history. It uses no worker APIs, so tests run it directly. |
| `SimulationClient` | `simulation/` | The page's side. Sends requests, tracks which run is current (frames from a replaced run are dropped), builds the run's history from the frames (with `HistoryDownsampler`) and says when it's `busy`. `onFrame` and `onError` tell the page about new frames and failures. `WorkerSimulationClient` (in `simulation/worker/`) talks to the worker, and if the worker fails it drops it, reports the error and starts a new one on the next request; `InProcessSimulationClient` runs the host on the same thread, for tests and for the **Page thread** setting. `dispose` frees the simulation; the next `load` starts a fresh one. |
| `HistoryDownsampler` | `simulation/` | Keeps a run's history in bounded memory. Ticks are grouped into stretches, and each stretch keeps only the lowest and highest sample of each species, so no peak or crash is lost. Above 256 stretches, neighbours are merged in pairs. A run of up to 256 samples is kept in full. The first and latest samples are always kept. |
| `style.css` | styles | The page's look. |

**Depends on:** `application`, `util` (`Mulberry32` only in the presets, `main.tsx` and the worker entry) and the
model. Nothing depends on `presentation`.

---

## How one tick flows through the domains

1. **presentation:** the play loop in `JarPanel` asks `SimulationClient` to
   advance. The request goes to the worker, where `SimulationHost` calls
   `Simulation.tick()`. (On the **Page thread** setting, the host runs on the
   page instead.)
2. **application:** `Simulation` asks `Ecosystem` to advance its jar by one
   tick, in place, passing in the run's seeded `Random`.
3. **ecosystem:** `Ecosystem` puts the animals in update order and calls
   `act()` on each one that is still alive.
4. **animal:** each `act()` checks old age, adds 1 to `age` and runs the
   species' `behave()`. That asks the **jar** about neighbours and tells it to
   `move`, `place` or `remove` animals.
5. **application:** `Simulation` records the new population, keeping only the
   latest sample.
6. **presentation:** in the worker, `SimulationHost` encodes the jar as one
   byte per cell and sends it back with the new samples. On the page,
   `SimulationClient` adds the samples to the downsampled history, and
   `JarPanel` re-renders with that frame: `JarCanvas` redraws the cells and
   `LineChart` the history.

With the compact model the flow is the same, with `CompactSimulation`,
`CompactEcosystem`, `CompactJar` and the species rules in place of `Simulation`,
`Ecosystem`, `Jar` and the animals.

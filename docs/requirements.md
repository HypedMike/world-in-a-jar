# Requirements

What "A little ecosystem in a jar" (B13) must do. It is a toy simulation of
rabbits and foxes on a grid, not a model of real biology.

## 1. Coursework requirements

These come from the brief, as summarised in the [README](../README.md).

| ID  | Requirement                                                                            | Where                                                    | Status  |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------- |
| C1  | Task 1: show an animated grid with two populations.                                    | "The jar" panel                                          | Done    |
| C2  | Task 1: let the user change one parameter of the rules and see the populations change. | Rabbit birth chance, in Settings                         | Done    |
| C3  | Task 1: replay a run from the same start.                                              | Replay button, `lib/application/Simulation.ts`           | Done    |
| C4  | Task 2: work out one update by hand and compare it with the code.                      | [hand-worked-update.md](hand-worked-update.md)           | Done    |
| C5  | Task 2: show a result that depends on the update order.                                | [update-order.md](update-order.md)                       | Done    |
| C6  | Task 3: record the AI prompts and how the output was checked.                          | [AI_LOG.md](AI_LOG.md), [ai-revision.md](ai-revision.md) | Partial |
| C7  | Task 2: replay the same start with two parameter values and plot the populations.      | "Compare two runs" panel                                 | Done    |

The project adds the requirements below to these.

## 2. Simulation rules

| ID  | Requirement                                                                                                                                                                               | Status |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| S1  | The grid has walls at its edges. Neighbours are the cells to the north, east, south and west.                                                                                             | Done   |
| S2  | A cell holds at most one animal.                                                                                                                                                          | Done   |
| S3  | Animals act one at a time and see the moves made earlier in the same tick. Each animal alive at the start of a tick gets at most one turn.                                                | Done   |
| S4  | An animal eaten before its turn does not act. A baby waits until the next tick.                                                                                                           | Done   |
| S5  | A rabbit moves to a random empty neighbour, or stays if there is none. If it moved, it may leave a baby behind, with probability _birth rate_.                                            | Done   |
| S6  | A fox moves onto a neighbouring rabbit and eats it, gaining 4 energy. With no rabbit nearby, it loses 1 energy and moves to an empty neighbour if there is one. At 0 energy it dies.      | Done   |
| S7  | A fox that moved and has at least 10 energy may breed, with probability _birth rate_ (default 1). The baby takes half its energy, rounded down.                                           | Done   |
| S8  | Every animal dies of old age. Its death age is drawn when it is created: the species' average age (rabbit 40, fox 60) plus or minus up to _death randomness_ (default 5), and at least 1. | Done   |
| S9  | Four update orders are available: row by row, shuffled every tick, rabbits first, foxes first.                                                                                            | Done   |
| S10 | All randomness comes from a seeded generator, so the same start, seed and settings always give the same run.                                                                              | Done   |

## 3. User interface

| ID  | Requirement                                                                                                                                                                                                     | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| U1  | Choose a built-in starting state: Region (120×120, selected at first), Town (40×40), City (80×80), State (180×180), World (1000×1000) or the hand-worked example (3×1).                                                                              | Done   |
| U2  | Play, pause, advance one tick, and replay from tick 0.                                                                                                                                                          | Done   |
| U3  | Set the speed from 1 to 60 ticks per second.                                                                                                                                                                    | Done   |
| U4  | Change the rabbit birth chance, each species' average age, the death randomness and the update order. A change replays the same start with the new rules.                                                       | Done   |
| U5  | Show the current tick and the number of rabbits and foxes.                                                                                                                                                      | Done   |
| U6  | Chart both populations over the whole run.                                                                                                                                                                      | Done   |
| U7  | Stop playing when the jar is empty.                                                                                                                                                                             | Done   |
| U8  | If the simulation fails, stop playing and show the reason. Replay starts it again.                                                                                                                              | Done   |
| U9  | Offer light and dark themes, or follow the system, and remember the choice.                                                                                                                                     | Done   |
| U10 | Show CPU use, time per tick and memory in a Monitor tab. Memory is only available in Chromium browsers.                                                                                                         | Done   |
| U11 | Choose where the simulation runs (background worker or page) and which model it uses (one object per animal, or compact).                                                                                       | Done   |
| U12 | Compare two rabbit birth chances: replay the selected start for 250 ticks with each, plot both runs on one chart and list the start, peak, final count and extinction tick. The other rules come from Settings. | Done   |

## 4. Quality requirements

| ID  | Requirement                                                                                                                               | Status  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Q1  | The page stays responsive while a large jar runs in the worker. If ticks are too slow, the jar plays slower instead of queueing requests. | Done    |
| Q2  | The history kept for the chart stays bounded on long runs, without losing peaks or crashes.                                               | Done    |
| Q3  | Both models give exactly the same run for the same start and settings.                                                                    | Partial |
| Q4  | The model folders don't use the DOM, storage or `Math.random`, and don't import from `application` or `presentation` (tests may).         | Done    |
| Q5  | Constants and interfaces have their own folders, enforced by `src/testing/conventions.test.ts`.                                           | Done    |
| Q6  | Every change in behaviour comes with tests. `pnpm test` and `pnpm typecheck` must pass.                                                   | Ongoing |

## Out of scope

- Realistic biology.
- Species other than rabbits and foxes.
- A server, user accounts or shared runs.
- Creating or saving your own starting states in the app.
- Exporting a run from the app. The code can produce CSV, but no button uses it.

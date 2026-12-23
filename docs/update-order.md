# A result that depends on the update order (Task 2)

Animals update **in place, one at a time**: each one sees the moves made
earlier in the same tick. So the order in which they act is part of the rules.

## The mechanism

The [hand-worked example](hand-worked-update.md) shows it in one tick:

| Start        | Row-major result | Foxes-first result |
| ------------ | ---------------- | ------------------ |
| `. r F(3)`   | `r F(2) .` (rabbit escapes) | `. F(7) .` (eaten) |
| `F(3) r .`   | `. F(7) .` (eaten)          | `. F(7) .` (eaten) |

With **row-major** order, a rabbit that is *before* a fox in reading order
(above it, or to its left) moves first and can step away. A rabbit *after* the
fox gets eaten before it can move. On a big grid that is a built-in
directional bias: being up/left of a fox is safer than being down/right.

- **Rabbits first:** every rabbit gets to flee before any fox hunts → fewer
  rabbits eaten each tick.
- **Foxes first:** every fox hunts before any rabbit moves → the most rabbits eaten.
- **Shuffled:** no direction is favoured; on average it sits between the two.

## How to show it in the app

1. Select a preset, e.g. "Meadow (40×40, few foxes)".
2. In **Settings**, set the birth chance (e.g. 0.3) and the update order to
   "All rabbits, then all foxes". Play to tick 300 and note the chart.
3. Change only the update order to "All foxes, then all rabbits". The same start
   replays from tick 0; play to tick 300 again and compare the two charts.

## What we observed

_TODO: fill in from your own run, e.g. "With foxes-first, foxes peak earlier and
higher, then crash at tick N because they ate the rabbits faster…". Include the
chart or CSV and the preset/seed you used so it can be replayed._

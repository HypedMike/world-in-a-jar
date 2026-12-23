# A result that depends on the update order

Animals update **in place, one at a time**: each one sees the moves made
earlier in the same tick. So the order in which they act is part of the rules.

## The mechanism

The [hand-worked example](hand-worked-update.md) shows it in one tick:

| Start      | Row-major result            | Foxes-first result |
| ---------- | --------------------------- | ------------------ |
| `. r F(3)` | `r F(2) .` (rabbit escapes) | `. F(7) .` (eaten) |
| `F(3) r .` | `. F(7) .` (eaten)          | `. F(7) .` (eaten) |

With **row-major** order, a rabbit that is _before_ a fox in reading order
(above it, or to its left) moves first and can step away. A rabbit _after_ the
fox gets eaten before it can move. On a big grid that is a built-in
directional bias: being up/left of a fox is safer than being down/right.

- **Rabbits first:** every rabbit moves before any fox hunts. A rabbit next to
  a fox may step away, but it moves at random, so it may also step towards one.
  Babies are born before the hunt, so they can be eaten in the same tick.
- **Foxes first:** every fox hunts before any rabbit moves. Rabbits can't get
  away first, but this tick's babies are born after the hunt and are safe until
  the next tick.
- **Shuffled:** a new random order every tick, so no direction is favoured.

So which order eats more rabbits depends on the birth chance (see below).

## How to show it in the app

1. Select the preset "Town jar (40x40, many foxes)" (seed 7).
2. In **Settings**, set the birth chance to 0.3 and the update order to
   "All rabbits, then all foxes". Play to tick 300 and note the chart.
3. Change only the update order to "All foxes, then all rabbits". The same start
   replays from tick 0; play to tick 300 again and compare the two charts.

## What we observed

Town jar (seed 7), birth chance 0.3, all other settings at their defaults,
300 ticks. Every run starts with 505 rabbits and 146 foxes. The runs were made
by calling the simulation code directly, not by clicking through the app; the
object and compact models gave identical histories.

| Update order  | Fox peak (tick) | Foxes die out | Rabbits die out | Tick 300 (rabbits / foxes) |
| ------------- | --------------- | ------------- | --------------- | -------------------------- |
| Rabbits first | 849 (8)         | no            | no              | 41 / 155                   |
| Foxes first   | 682 (8)         | tick 21       | no              | 1597 / 0                   |
| Row by row    | 751 (8)         | tick 19       | tick 12         | 0 / 0                      |
| Shuffled      | 741 (8)         | tick 19       | no              | 1573 / 0                   |

**Only the order changed, and the ending changed completely.** With rabbits
first, both species survive and keep rising and falling. With foxes first, the
foxes starve by tick 21 and the rabbits fill the jar (1600 cells). Row by row,
both species die out.

### Why foxes peak higher with rabbits first

We expected foxes-first to eat the most rabbits. It was the other way round: in
the first tick the foxes ate 113 rabbits with rabbits first and 105 with foxes
first, and the gap grew over the next ticks. The babies explain it. We compared
the first tick on 200 random starts (same size and densities as Town, seeds
1–200):

| Birth chance | Rabbits eaten in tick 1, rabbits first | Foxes first |
| ------------ | -------------------------------------- | ----------- |
| 0            | 100.5 on average                       | 113.4       |
| 0.3          | 120.6 on average                       | 113.4       |

Without births, hunting first does eat more. With births, rabbits-first adds
newborns to the grid just before the hunt, and that outweighs the escapes. More
food means more fox births, so the fox peak is higher.

### How general is it?

- **The fox peak is a reliable effect:** it was higher with rabbits first than
  with foxes first on all 200 starts (778.5 against 613.5 on average).
- **Who survives is not:** after the crash only a few animals are left, so
  chance decides. Over the 200 starts, foxes died out within 300 ticks in 185
  runs with rabbits first and 166 with foxes first. In the City jar (seed 42)
  the outcome is the reverse of Town: foxes die out at tick 28 with rabbits
  first, and both species survive with foxes first.

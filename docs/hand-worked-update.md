# Hand-worked update (Task 2)

A tiny grid where every choice is forced, so one tick can be computed on paper
and compared with the code. Checked automatically in `src/lib/ecosystem/test/ecosystem.test.ts`
("hand-worked update").

## Setup

One row, three cells, walls on both ends (no wrap-around):

```
index:   0   1   2
cell:    .   r   F(3)
```

- `.` empty, `r` rabbit, `F(3)` fox with energy 3.
- Traits (`HAND_TRAITS` in `src/testing/helpers.ts`):
  - rabbit `birthRate = 0`: no baby rabbits;
  - fox `energyGain = 4`, `birthEnergy = 10`: no fox gets enough energy to breed here;
  - `averageAge = 100`, `deathRandomness = 0` for both: nobody dies of old age in one tick.
- So randomness never decides anything.
- Neighbours of index 1 are 0 and 2. Neighbours of index 2 are only 1.

## Order 1: row-major (left → right)

Animals present at the start, in order: rabbit at 1, then fox at 2.

1. **Rabbit (1).** Empty neighbours: {0} (index 2 holds the fox). Only one
   choice, so it moves to 0. With `birthRate = 0` it never leaves a baby, so cell 1 becomes empty.
   Grid: `r . F(3)`
2. **Fox (2).** Rabbit neighbours: none (cell 1 is now empty). Empty neighbours: {1}.
   It moves to 1 and loses 1 energy: 3 → 2. 2 > 0, so it lives. 2 < 10, so no baby.
   Grid: `r F(2) .`

**Result:** `r 2 .` (code: `tickRows([".r3"], "row-major")` gives `["r2."]`) ✔

## Order 2: foxes first

1. **Fox (2).** Rabbit neighbours: {1}. It moves to 1, eats, energy 3 + 4 = 7.
   7 < 10, so no baby. Cell 2 becomes empty.
   Grid: `. F(7) .`
2. **Rabbit (1).** It was eaten, so it is no longer in the jar and its turn is
   skipped (`jar.contains(animal)` in `Ecosystem.advance`).

**Result:** `. 7 .` (code: `tickRows([".r3"], "foxes-first")` gives `[".7."]`) ✔

## Order 1 again, mirrored grid

`F(3) r .`: row-major visits the fox first, so the fox eats.

**Result:** `. 7 .` (code: `tickRows(["3r."], "row-major")` gives `[".7."]`) ✔

The same situation gives the opposite outcome depending on which side the fox is on.
See [update-order.md](update-order.md).

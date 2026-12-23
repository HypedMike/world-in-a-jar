# Why the compact model is faster

The project can run the same simulation in two ways. The **object model**
(`animal`, `jar`, `ecosystem`) makes one object per animal. The **compact
model** (`compact`) keeps the animals' data in typed arrays, and an animal is
just the index of its cell. Both give the same run, tick for tick.

In our measurements the compact model is about **3 to 4 times faster** and uses
about **a fifth of the memory** when a big jar is full. Most of the gain comes
from cheaper turns. Creating fewer objects helps too, but it is the smaller part.

## Measurements

| | Object model | Compact model | Ratio |
| --- | --- | --- | --- |
| **State jar** (180×180), 200 ticks | 162 ms | 59 ms | 2.7× |
| **State jar**, 3000 ticks | 2449 ms | 879 ms | 2.8× |
| **World jar** (1000×1000), 30 ticks | 1381 ms | 366 ms | 3.8× |
| World jar, loading the start | 68 ms | 10 ms | 7× |
| World jar, memory at the start (about 240,000 animals) | 75.7 MB | 16.2 MB | 4.7× |
| World jar, memory after 30 ticks (about 15,000 animals) | 54.9 MB | 20.1 MB | 2.7× |
| World jar, memory allocated in a typical tick | about 65 MB | about 2.5 MB | 26× |

Times are medians of 11 runs, each in its own process, with the default
settings at the time (row-major order, rabbit birth chance 0.3; the default is
now 0.2). Allocation is the median tick, over 5 runs. Held
memory is one run, read after a garbage collection. Machine: Apple M4 Pro,
Node 24.7.

## Where the time goes

On the World jar the compact model saves about 1000 ms over 30 ticks:

| Source | Object model | Compact model | Share of the saving |
| --- | --- | --- | --- |
| Garbage collection | 89 ms | 3 ms | about 9% |
| Building the turn order | 188 ms | 52 ms | about 13% |
| Everything else, mostly the animals' turns | about 1100 ms | about 310 ms | the rest, almost 80% |

The first two were measured separately and can overlap slightly, so the shares
are approximate.

### 1. A turn does less work

This is the biggest part. Take a fox looking for a rabbit:

- **Object model:** `Fox` asks the jar for its neighbours as `Position`
  objects. For each one, `Jar.animalAt` checks that the position is inside the
  jar, turns x and y back into an index, and returns the `Animal`. Then the fox
  reads that animal's `species`.
- **Compact model:** `FoxRules` gets the neighbours as cell numbers and reads
  `species[cell]`, one byte in an array.

In a CPU profile of the object model on the World jar, choosing the fox's
destination was the most expensive function. Moving shows the same difference:
`Jar.move` first checks that the animal is still in the jar and converts two
positions to indices, while `CompactJar.move` copies five numbers.

### 2. The data is close together

An object is a separate piece of memory, and the grid only holds references to
it. Reading a neighbour's species means following a reference to wherever that
animal is. In a typed array, neighbours to the left and right are next to each
other, so the processor often has them in its cache already.

This probably explains part of why the gain is larger on the World jar (3.8×)
than on the State jar (2.7×). We did not measure cache misses, so it is an
explanation and not a result.

### 3. The turn order is cheaper to build

Each tick the object model makes an array of all the animals and then a second
one in acting order. The compact model writes cell numbers into one `Int32Array`
that it reuses every tick.

### 4. There is less garbage to collect

In the object model every birth creates an animal and a temporary traits object,
and every tick creates the turn-order arrays. JavaScript has to clean all of
that up later. In the compact model a birth only writes numbers into arrays that
already exist.

It is easy to assume this is the main reason. It isn't: garbage collection was
only about 6% of the object model's time.

## Why it uses less memory

A compact animal takes 17 bytes: 1 for the species and 4 each for age, death age,
energy and `actedAt`. For a million cells that is 16.2 MB, exactly what we
measured at the start. The turn order adds 4 bytes per cell from the first tick.

In the object model each animal carries its own copy of its species' traits (birth
rate, average age and so on), which are the same for every rabbit. The compact
model stores them once, in the shared `RabbitRules` and `FoxRules` objects. The
object model's grid also has one `Position` object per cell, which is why it
still held 54.9 MB when few animals were left.

## What it costs

- **Readability.** `this.energy -= 1` is clearer than `energy[cell] -= 1`.
- **Fixed memory.** Compact uses the same memory for an empty jar as for a full
  one.
- **More care when changing it.** A new field needs a new array, and `move` has
  to copy it.
- **Whole numbers only.** Death ages are stored as integers, so an average age
  with decimals could give a different run. The app only accepts whole numbers.

The object model stays the default because it shows the rules more clearly, and
at 0.6 ms per tick it is already fast enough for the State jar. Compact is worth
it for jars like World, where a typical tick drops from about 52 ms to 15 ms.

## A warning about `pnpm bench`

`pnpm bench` shows a smaller difference: 1.7× on the World jar and none on the
State jar. The cause is the test runner. On the State jar, one compact tick takes
0.26 ms in plain Node but 0.77 ms under Vitest, even when it runs alone. The
object model takes about 0.75 ms in both.

The likely reason is that Vitest rewrites every use of an imported value into a
property lookup. The compact model reads the imported `CellCode` constants
for almost every cell, so it pays the most. We did not test this directly.

The numbers in this document come from the same source code, bundled with Vite and
run directly in Node. That is closer to the built app, but the script was a
one-off and is not in the repository.

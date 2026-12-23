import type { UpdateOrder } from "../ecosystem/interfaces/updateOrder";
import type { Random } from "../util/Random";
import type { CompactJar } from "./CompactJar";
import { CellCode } from "./constants/cellCode";
import type { CellCodeValue } from "./interfaces/cellCode";

/**
 * Writes the occupied cells into `out` in acting order and returns how many
 * there are. It gives the same order as `actingOrder` in the object model,
 * and "shuffled" uses the same random numbers. `out` must have room for every
 * cell of the jar.
 */
export function fillActingOrder(order: UpdateOrder, jar: CompactJar, random: Random, out: Int32Array): number {
  switch (order) {
    case "row-major":
      return occupied(jar, out);
    case "shuffled":
      return shuffleInPlace(random, out, occupied(jar, out));
    case "rabbits-first":
      return speciesFirst(jar, CellCode.RABBIT, out);
    case "foxes-first":
      return speciesFirst(jar, CellCode.FOX, out);
  }
}

/** Every occupied cell, row by row. */
function occupied(jar: CompactJar, out: Int32Array): number {
  const { species, size } = jar;
  let n = 0;
  for (let i = 0; i < size; i++) if (species[i] !== CellCode.EMPTY) out[n++] = i;
  return n;
}

/** The cells of `first` row by row, then every other occupied cell row by row. */
function speciesFirst(jar: CompactJar, first: CellCodeValue, out: Int32Array): number {
  const { species, size } = jar;
  let n = 0;
  for (let i = 0; i < size; i++) if (species[i] === first) out[n++] = i;
  for (let i = 0; i < size; i++) {
    const s = species[i];
    if (s !== CellCode.EMPTY && s !== first) out[n++] = i;
  }
  return n;
}

/**
 * Fisher–Yates on the first `length` items, in place. The same steps as
 * `shuffle` in util/Random, so it uses the same random numbers.
 */
function shuffleInPlace(random: Random, items: Int32Array, length: number): number {
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random.next() * (i + 1));
    const t = items[i]!;
    items[i] = items[j]!;
    items[j] = t;
  }
  return length;
}

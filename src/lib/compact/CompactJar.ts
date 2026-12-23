import { Animal } from "../animal/Animal";
import { SPECIES } from "../animal/constants/species";
import type { AnimalState } from "../animal/interfaces/animalFactory";
import type { SpeciesTraits } from "../animal/interfaces/traits";
import type { JarSnapshot } from "../jar/interfaces/jarSnapshot";
import type { Population } from "../jar/interfaces/population";
import type { Random } from "../util/Random";
import { CellCode, SPECIES_CODE } from "./constants/cellCode";
import type { CellCodeValue } from "./interfaces/cellCode";

/**
 * The same bounded grid as `Jar` (walls, no wrap-around, at most one animal
 * per cell), but with no object per animal. Each animal field is a typed
 * array with one slot per cell, and an animal is just the index of the cell
 * it is in. Births, moves and deaths only write numbers, so a tick creates
 * no objects, and a copy is a few `slice()` calls.
 *
 * The arrays are public so that the species rules and CompactEcosystem can
 * read and change an animal's age and energy without a method call per field.
 * Only `place`, `move` and `remove` change which cells are occupied: they
 * keep the population counts right.
 */
export class CompactJar {
  readonly width: number;
  readonly height: number;
  /** width × height: the number of cells. */
  readonly size: number;

  /** A `CellCode` per cell: EMPTY, or the species of the animal there. */
  readonly species: Uint8Array;
  /** Turns the animal in this cell has lived. */
  readonly age: Int32Array;
  /** The turn on which the animal in this cell dies of old age. */
  readonly deathAge: Int32Array;
  /** Energy of the fox in this cell (0 for other species). */
  readonly energy: Int32Array;
  /**
   * The tick on which the animal in this cell last acted or was born. It moves
   * with the animal. CompactEcosystem uses it so an animal acts at most once
   * per tick and a newborn waits until the next tick.
   */
  readonly actedAt: Uint32Array;

  /** Ticks begun so far; newborns are stamped with it. */
  private tick = 0;
  /** Animals per species, indexed by CellCode. */
  private readonly counts = new Int32Array(SPECIES.length + 1);

  constructor(width: number, height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
      throw new Error(`Invalid jar size ${width}×${height}`);
    }
    this.width = width;
    this.height = height;
    this.size = width * height;
    this.species = new Uint8Array(this.size);
    this.age = new Int32Array(this.size);
    this.deathAge = new Int32Array(this.size);
    this.energy = new Int32Array(this.size);
    this.actedAt = new Uint32Array(this.size);
  }

  // ---- queries ----

  /** The cell index of (x, y). */
  cellAt(x: number, y: number): number {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= this.width || y >= this.height) {
      throw new Error(`(${x}, ${y}) is outside the jar`);
    }
    return y * this.width + x;
  }

  isEmpty(cell: number): boolean {
    return this.species[cell] === CellCode.EMPTY;
  }

  /**
   * Orthogonal neighbours in a fixed order: N, E, S, W (the same order as
   * `Jar.neighbours`). Writes them to `out` and returns how many there are.
   */
  neighbours(cell: number, out: Int32Array): number {
    const { width } = this;
    const x = cell % width;
    let n = 0;
    if (cell >= width) out[n++] = cell - width;
    if (x < width - 1) out[n++] = cell + 1;
    if (cell < this.size - width) out[n++] = cell + width;
    if (x > 0) out[n++] = cell - 1;
    return n;
  }

  /** Empty orthogonal neighbours, N, E, S, W. Fills `out` like neighbours(). */
  emptyNeighbours(cell: number, out: Int32Array): number {
    const { width, species } = this;
    const x = cell % width;
    let n = 0;
    if (cell >= width && species[cell - width] === CellCode.EMPTY) out[n++] = cell - width;
    if (x < width - 1 && species[cell + 1] === CellCode.EMPTY) out[n++] = cell + 1;
    if (cell < this.size - width && species[cell + width] === CellCode.EMPTY) out[n++] = cell + width;
    if (x > 0 && species[cell - 1] === CellCode.EMPTY) out[n++] = cell - 1;
    return n;
  }

  population(): Population {
    const population = {} as Record<(typeof SPECIES)[number], number>;
    for (const s of SPECIES) population[s] = this.counts[SPECIES_CODE[s]]!;
    return population;
  }

  // ---- commands ----

  /**
   * Starts a new tick and returns its number. Animals placed from now on are
   * newborns of this tick.
   */
  beginTick(): number {
    return ++this.tick;
  }

  /** Puts a new animal in an empty cell. It counts as born on the current tick. */
  place(cell: number, code: CellCodeValue, age: number, deathAge: number, energy: number): void {
    if (code === CellCode.EMPTY) throw new Error("Cannot place an empty animal");
    if (this.species[cell] !== CellCode.EMPTY) throw new Error(`Cell ${cell} is occupied`);
    this.species[cell] = code;
    this.age[cell] = age;
    this.deathAge[cell] = deathAge;
    this.energy[cell] = energy;
    this.actedAt[cell] = this.tick;
    this.counts[code]!++;
  }

  /** Moves the animal in `from`, with all its fields, to the empty cell `to`. */
  move(from: number, to: number): void {
    if (this.species[from] === CellCode.EMPTY) throw new Error(`No animal in cell ${from} to move`);
    if (this.species[to] !== CellCode.EMPTY) throw new Error(`Cell ${to} is occupied`);
    this.species[to] = this.species[from]!;
    this.age[to] = this.age[from]!;
    this.deathAge[to] = this.deathAge[from]!;
    this.energy[to] = this.energy[from]!;
    this.actedAt[to] = this.actedAt[from]!;
    this.species[from] = CellCode.EMPTY;
  }

  remove(cell: number): void {
    const code = this.species[cell]!;
    if (code === CellCode.EMPTY) throw new Error(`No animal in cell ${cell} to remove`);
    this.species[cell] = CellCode.EMPTY;
    this.counts[code]!--;
  }

  /** Deep copy. */
  clone(): CompactJar {
    const copy = new CompactJar(this.width, this.height);
    copy.species.set(this.species);
    copy.age.set(this.age);
    copy.deathAge.set(this.deathAge);
    copy.energy.set(this.energy);
    copy.actedAt.set(this.actedAt);
    copy.counts.set(this.counts);
    copy.tick = this.tick;
    return copy;
  }

  // ---- snapshots (the same format as Jar's) ----

  toSnapshot(): JarSnapshot {
    const cells: (AnimalState | null)[] = new Array(this.size);
    for (let i = 0; i < this.size; i++) {
      switch (this.species[i]) {
        case CellCode.RABBIT:
          cells[i] = { species: "rabbit", age: this.age[i]! };
          break;
        case CellCode.FOX:
          cells[i] = { species: "fox", energy: this.energy[i]!, age: this.age[i]! };
          break;
        default:
          cells[i] = null;
      }
    }
    return { width: this.width, height: this.height, cells };
  }

  /**
   * Builds a jar from a snapshot. Like `Jar.fromSnapshot` with an
   * AnimalFactory, it goes through the cells row by row and draws each
   * animal's death age from `random`, so both models start from the same
   * death ages.
   */
  static fromSnapshot(snapshot: JarSnapshot, traits: SpeciesTraits, random: Random): CompactJar {
    const jar = new CompactJar(snapshot.width, snapshot.height);
    if (snapshot.cells.length !== jar.size) throw new Error("Snapshot size mismatch");
    snapshot.cells.forEach((state, i) => {
      if (!state) return;
      switch (state.species) {
        case "rabbit":
          jar.place(i, CellCode.RABBIT, state.age ?? 0, Animal.drawDeathAge(traits.rabbit, random), 0);
          return;
        case "fox":
          if (state.energy === undefined) throw new Error("A fox needs an energy value");
          jar.place(i, CellCode.FOX, state.age ?? 0, Animal.drawDeathAge(traits.fox, random), state.energy);
          return;
      }
    });
    return jar;
  }
}

import type { Animal } from "../animal/Animal";
import { AnimalFactory } from "../animal/AnimalFactory";
import type { Species } from "../animal/interfaces/species";
import { emptyPopulation } from "./Population";
import type { Population } from "./interfaces/population";
import type { JarSnapshot } from "./interfaces/jarSnapshot";
import { Position } from "./Position";

/**
 * Aggregate root: a bounded grid (walls, no wrap-around) where each cell holds
 * at most one Animal. All changes to where animals are go through the Jar,
 * which keeps every animal's `position` in sync with its cell.
 */
export class Jar {
  readonly width: number;
  readonly height: number;
  private readonly cells: (Animal | null)[];
  /** Shared, immutable Position objects, one per cell. */
  private readonly positions: readonly Position[];
  /** Animals of each species, kept up to date by place and remove. */
  private readonly counts: Record<Species, number> = emptyPopulation();

  constructor(width: number, height: number, positions?: readonly Position[]) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
      throw new Error(`Invalid jar size ${width}×${height}`);
    }
    this.width = width;
    this.height = height;
    this.cells = new Array<Animal | null>(width * height).fill(null);
    this.positions =
      positions ?? Array.from({ length: width * height }, (_, i) => new Position(i % width, Math.floor(i / width)));
  }

  // ---- queries ----

  at(x: number, y: number): Position {
    return this.positions[this.indexOf(x, y)]!;
  }

  animalAt(p: Position): Animal | null {
    return this.cells[this.index(p)]!;
  }

  isEmpty(p: Position): boolean {
    return this.animalAt(p) === null;
  }

  /** Is this animal still in the jar (not eaten or starved)? */
  contains(animal: Animal): boolean {
    return this.animalAt(animal.position) === animal;
  }

  /**
   * Orthogonal neighbours in a fixed order: N, E, S, W.
   * Fills and returns `out` when given (it is cleared first), so a caller can
   * reuse one array instead of making a new one on every turn.
   */
  neighbours(p: Position, out: Position[] = []): Position[] {
    const i = this.index(p);
    out.length = 0;
    if (p.y > 0) out.push(this.positions[i - this.width]!);
    if (p.x < this.width - 1) out.push(this.positions[i + 1]!);
    if (p.y < this.height - 1) out.push(this.positions[i + this.width]!);
    if (p.x > 0) out.push(this.positions[i - 1]!);
    return out;
  }

  /** Every empty cell, row by row (top-left first). */
  emptyCells(): Position[] {
    return this.positions.filter((p) => this.isEmpty(p));
  }

  /** Empty orthogonal neighbours, N, E, S, W. Fills `out` like neighbours(). */
  emptyNeighbours(p: Position, out: Position[] = []): Position[] {
    const i = this.index(p);
    const { cells, positions, width } = this;
    out.length = 0;
    if (p.y > 0 && cells[i - width] === null) out.push(positions[i - width]!);
    if (p.x < width - 1 && cells[i + 1] === null) out.push(positions[i + 1]!);
    if (p.y < this.height - 1 && cells[i + width] === null) out.push(positions[i + width]!);
    if (p.x > 0 && cells[i - 1] === null) out.push(positions[i - 1]!);
    return out;
  }

  /** All animals, row-major (left→right, top→bottom). */
  animals(): Animal[] {
    return this.cells.filter((a): a is Animal => a !== null);
  }

  population(): Population {
    return { ...this.counts };
  }

  // ---- commands ----

  /** Put a new animal in its (empty) cell. */
  place(animal: Animal): void {
    const i = this.index(animal.position);
    if (this.cells[i]) throw new Error(`Cell ${animal.position} is occupied`);
    this.cells[i] = animal;
    this.counts[animal.species]++;
  }

  /** Move an animal to an empty cell. */
  move(animal: Animal, to: Position): void {
    if (!this.contains(animal)) throw new Error("Cannot move an animal that is not in the jar");
    const j = this.index(to);
    if (this.cells[j]) throw new Error(`Cell ${to} is occupied`);
    this.cells[this.index(animal.position)] = null;
    this.cells[j] = animal;
    animal.position = this.positions[j]!;
  }

  remove(animal: Animal): void {
    if (!this.contains(animal)) throw new Error("Cannot remove an animal that is not in the jar");
    this.cells[this.index(animal.position)] = null;
    this.counts[animal.species]--;
  }

  /** Deep copy: new Jar with cloned animals. */
  clone(): Jar {
    const copy = new Jar(this.width, this.height, this.positions);
    for (const a of this.cells) if (a) copy.place(a.clone());
    return copy;
  }

  // ---- snapshots ----

  toSnapshot(): JarSnapshot {
    return {
      width: this.width,
      height: this.height,
      cells: this.cells.map((a) => (a ? AnimalFactory.stateOf(a) : null)),
    };
  }

  static fromSnapshot(snapshot: JarSnapshot, factory: AnimalFactory): Jar {
    const jar = new Jar(snapshot.width, snapshot.height);
    if (snapshot.cells.length !== snapshot.width * snapshot.height) throw new Error("Snapshot size mismatch");
    snapshot.cells.forEach((state, i) => {
      if (state) jar.place(factory.create(state, jar.positions[i]!));
    });
    return jar;
  }

  private index(p: Position): number {
    return this.indexOf(p.x, p.y);
  }

  private indexOf(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) throw new Error(`(${x}, ${y}) is outside the jar`);
    return y * this.width + x;
  }
}

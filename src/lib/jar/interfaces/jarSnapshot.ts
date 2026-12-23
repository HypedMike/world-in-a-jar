import type { AnimalState } from "../../animal/interfaces/animalFactory";

/**
 * Plain-data picture of a jar: no classes, safe to store as JSON.
 * Holds per-animal state only (species, energy, age). Traits such as birth rate
 * are applied when the snapshot is turned back into a Jar, so the same
 * snapshot can be replayed with different rules. Death ages are not stored:
 * they follow from averageAge and deathRandomness, so they are drawn again
 * (from the run's seeded RNG) whenever the snapshot is loaded.
 */
export interface JarSnapshot {
  readonly width: number;
  readonly height: number;
  /** Row-major; null = empty cell. */
  readonly cells: readonly (AnimalState | null)[];
}

import type { Species } from "./species";

/** The per-animal state that is not a species trait (what a snapshot stores). */
export interface AnimalState {
  species: Species;
  /** Only for species that have energy (foxes). */
  energy?: number;
  /** Turns already taken. Missing means 0 (a newborn), e.g. in older saves. */
  age?: number;
}

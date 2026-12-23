import { SPECIES } from "../animal/constants/species";
import type { Species } from "../animal/interfaces/species";
import type { Population } from "./interfaces/population";

export function emptyPopulation(): Record<Species, number> {
  return Object.fromEntries(SPECIES.map((s) => [s, 0])) as Record<Species, number>;
}

export function totalAnimals(p: Population): number {
  return SPECIES.reduce((sum, s) => sum + p[s], 0);
}

import type { Species } from "../../animal";
import type { Population } from "../../jar";

export type PopulationSample = Population & { readonly tick: number };

export type PopulationHistory = readonly PopulationSample[];

export interface HistorySummary {
  final: Population;
  peak: Population;
  /** First tick each species hit 0, or null if it never did. */
  extinctAt: Record<Species, number | null>;
}

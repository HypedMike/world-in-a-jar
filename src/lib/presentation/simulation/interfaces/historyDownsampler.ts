import type { Species } from "../../../animal";
import type { PopulationSample } from "../../../application";

/** A stretch of ticks, reduced to each species' lowest and highest sample in it. */
export interface HistoryBucket {
  /** Which stretch: it covers ticks `index × width` to `(index + 1) × width − 1`. */
  index: number;
  low: Record<Species, PopulationSample>;
  high: Record<Species, PopulationSample>;
}

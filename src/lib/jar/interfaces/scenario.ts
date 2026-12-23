import type { JarSnapshot } from "./jarSnapshot";
import { VisualizationType } from "../constants/scenario";

/**
 * A saved starting state: a jar snapshot plus the seed for the run's
 * randomness. Replaying a scenario with the same traits and update order
 * always produces the same run.
 */
export interface Scenario {
  readonly name: string;
  readonly seed: number;
  readonly visualizationType: VisualizationType;
  readonly snapshot: JarSnapshot;
}

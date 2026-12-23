import type { PopulationHistory, SimulationSettings } from "../../../../application";
import type { Scenario } from "../../../../jar";
import type { SimulationClient } from "../../../simulation/SimulationClient";

/** One value for each of the two runs. */
export type Pair<T> = readonly [T, T];

export interface ComparePanelProps {
  /** The starting state both runs replay. */
  scenario: Scenario;
  /** The rules both runs share. Only the rabbit birth chance is replaced. */
  settings: SimulationSettings;
  /** One client per run, used by nothing else. */
  clients: Pair<SimulationClient>;
}

export interface Comparison {
  /** Both finished runs, or null until there is a result for the current rules. */
  histories: Pair<PopulationHistory> | null;
  running: boolean;
  error: string | null;
  run: () => void;
}

export interface ComparisonTableProps {
  birthRates: Pair<number>;
  histories: Pair<PopulationHistory>;
}

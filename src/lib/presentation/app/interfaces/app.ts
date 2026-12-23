import type { SimulationThread } from "../../simulation/interfaces/simulationThread";
import type { Scenario } from "../../../jar";
import type { PerfMonitor } from "../perf/PerfMonitor";
import type { SimulationClient } from "../../simulation/SimulationClient";

export interface AppProps {
  presets: readonly Scenario[];
  /** One client per thread the simulation can run on. */
  simulations: Record<SimulationThread, SimulationClient>;
  monitor: PerfMonitor;
}

import type { SimulationThread } from "../../../simulation/interfaces/simulationThread";
import type { PerfMonitor } from "../PerfMonitor";

export interface PerfViewProps {
  monitor: PerfMonitor;
  /** Where the simulation is running now. */
  thread: SimulationThread;
}

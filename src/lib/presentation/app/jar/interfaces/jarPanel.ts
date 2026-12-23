import type { SimulationSettings } from "../../../../application";
import type { SimulationThread } from "../../../simulation/interfaces/simulationThread";
import type { SimulationModel } from "../../../simulation/interfaces/simulationModel";
import type { Scenarios } from "./useScenarios";
import type { PerfMonitor } from "../../perf/PerfMonitor";
import type { SimulationClient } from "../../../simulation/SimulationClient";

export interface JarPanelProps {
  scenarios: Scenarios;
  settings: SimulationSettings;
  onSettingsChange: (settings: SimulationSettings) => void;
  simulation: SimulationClient;
  thread: SimulationThread;
  onThreadChange: (thread: SimulationThread) => void;
  /** How the simulation stores the animals. */
  model: SimulationModel;
  onModelChange: (model: SimulationModel) => void;
  monitor: PerfMonitor;
}

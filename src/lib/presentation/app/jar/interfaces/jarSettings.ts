import type { SimulationSettings } from "../../../../application";
import type { SimulationThread } from "../../../simulation/interfaces/simulationThread";
import type { SimulationModel } from "../../../simulation/interfaces/simulationModel";
import type { Scenarios } from "./useScenarios";

export interface JarSettingsProps {
  scenarios: Scenarios;
  settings: SimulationSettings;
  onSettingsChange: (settings: SimulationSettings) => void;
  thread: SimulationThread;
  onThreadChange: (thread: SimulationThread) => void;
  /** How the simulation stores the animals. */
  model: SimulationModel;
  onModelChange: (model: SimulationModel) => void;
  /** Another starting state was picked. */
  onStartChange: (index: number) => void;
}

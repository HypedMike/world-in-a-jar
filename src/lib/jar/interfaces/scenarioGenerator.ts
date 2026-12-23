import { VisualizationType } from "../constants/scenario";

export interface RandomScenarioOptions {
  name: string;
  width: number;
  height: number;
  seed: number;
  rabbitDensity: number;
  foxDensity: number;
  foxEnergy: number;
  visualizationType?: VisualizationType;
}

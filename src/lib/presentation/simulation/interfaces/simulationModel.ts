import type { SIMULATION_MODELS } from "../constants/simulationModels";

export type SimulationModel = (typeof SIMULATION_MODELS)[number];

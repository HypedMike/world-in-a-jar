export { historiesToCsv, summarize } from "./PopulationHistory";
export type { HistorySummary, PopulationHistory, PopulationSample } from "./interfaces/populationHistory";
export { Simulation } from "./Simulation";
export { CompactSimulation } from "./CompactSimulation";
export { DEFAULT_SETTINGS } from "./constants/simulationSettings";
export { withAverageAge, withDeathRandomness, withRabbitBirthRate } from "./SimulationSettings";
export type { SimulationSettings } from "./interfaces/simulationSettings";
export type { SimulationOptions } from "./interfaces/simulationOptions";

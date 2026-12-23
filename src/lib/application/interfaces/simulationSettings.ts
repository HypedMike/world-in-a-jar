import type { SpeciesTraits } from "../../animal";
import type { UpdateOrder } from "../../ecosystem";

/** Everything that defines the rules of a run (the scenario defines the start). */
export interface SimulationSettings {
  readonly traits: SpeciesTraits;
  readonly order: UpdateOrder;
}

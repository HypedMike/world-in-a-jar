import { AnimalFactory } from "../animal/AnimalFactory";
import type { SpeciesTraits } from "../animal/interfaces/traits";
import { Jar } from "./Jar";
import type { Random } from "../util/Random";
import type { Scenario } from "./interfaces/scenario";

/**
 * Builds the starting jar for a scenario, with animals following `traits`.
 * Death ages are drawn from `random`, so they are part of the replayable run.
 */
export function populateJar(
  scenario: Scenario,
  traits: SpeciesTraits,
  random: Random,
): Jar {
  return Jar.fromSnapshot(scenario.snapshot, new AnimalFactory(traits, random));
}

import type { Species } from "../animal";
import type { SimulationSettings } from "./interfaces/simulationSettings";

/** Copy of `settings` with a different rabbit birth rate: the one rule the UI exposes. */
export function withRabbitBirthRate(settings: SimulationSettings, birthRate: number): SimulationSettings {
  return { ...settings, traits: { ...settings.traits, rabbit: { ...settings.traits.rabbit, birthRate } } };
}

/** Copy of `settings` with a different average lifespan (in turns) for one species. */
export function withAverageAge(settings: SimulationSettings, species: Species, averageAge: number): SimulationSettings {
  return { ...settings, traits: { ...settings.traits, [species]: { ...settings.traits[species], averageAge } } };
}

/** Copy of `settings` with the same death randomness for every species. */
export function withDeathRandomness(settings: SimulationSettings, deathRandomness: number): SimulationSettings {
  const t = settings.traits;
  return { ...settings, traits: { rabbit: { ...t.rabbit, deathRandomness }, fox: { ...t.fox, deathRandomness } } };
}

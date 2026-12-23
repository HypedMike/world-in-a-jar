import type { SpeciesTraits } from "../interfaces/traits";

export const DEFAULT_TRAITS: SpeciesTraits = {
  rabbit: { birthRate: 0.3, averageAge: 40, deathRandomness: 5 },
  fox: {
    birthRate: 1,
    averageAge: 60,
    deathRandomness: 5,
    energyGain: 4,
    birthEnergy: 10,
  },
};

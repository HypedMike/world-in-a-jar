import { AnimalFactory, DEFAULT_TRAITS, type SpeciesTraits } from "../lib/animal";
import { Ecosystem, type UpdateOrder } from "../lib/ecosystem";
import { Jar } from "../lib/jar";
import { Mulberry32 } from "../lib/util/Mulberry32";
import { JarTextFormat } from "../lib/jar/JarTextFormat";

/**
 * rabbit birthRate 0 and deathRandomness 0: no random number decides anything
 * in hand-worked cases (every animal dies at exactly averageAge).
 */
export const HAND_TRAITS: SpeciesTraits = {
  rabbit: { birthRate: 0, averageAge: 100, deathRandomness: 0 },
  fox: { birthRate: 1, averageAge: 100, deathRandomness: 0, energyGain: 4, birthEnergy: 10 },
};

/** Death ages, if random, are drawn from `seed`. */
export function jarFrom(rows: string[], traits: SpeciesTraits = DEFAULT_TRAITS, seed = 0): Jar {
  return Jar.fromSnapshot(JarTextFormat.parse(rows), new AnimalFactory(traits, new Mulberry32(seed)));
}

export function rowsOf(jar: Jar): string[] {
  return JarTextFormat.format(jar.toSnapshot());
}

/** One tick of `rows`, returned as text. */
export function tickRows(rows: string[], order: UpdateOrder, traits: SpeciesTraits = HAND_TRAITS): string[] {
  return rowsOf(new Ecosystem(order).tick(jarFrom(rows, traits), new Mulberry32(0)));
}

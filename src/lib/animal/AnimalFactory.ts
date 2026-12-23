import type { Position } from "../jar/Position";
import type { Random } from "../util/Random";
import type { Animal } from "./Animal";
import { Fox } from "./Fox";
import { Rabbit } from "./Rabbit";
import type { Species } from "./interfaces/species";
import type { SpeciesTraits } from "./interfaces/traits";
import type { AnimalState } from "./interfaces/animalFactory";

/**
 * Creates animals of any species with the current traits. Each animal it
 * creates draws its death age from `random`, so the same snapshot, traits and
 * seed always give the same death ages.
 */
export class AnimalFactory {
  private readonly traits: SpeciesTraits;
  private readonly random: Random;

  constructor(traits: SpeciesTraits, random: Random) {
    this.traits = traits;
    this.random = random;
  }

  create(state: AnimalState, at: Position): Animal {
    switch (state.species) {
      case "rabbit":
        return new Rabbit(at, this.traits.rabbit, state.age ?? 0, this.random);
      case "fox":
        if (state.energy === undefined) throw new Error("A fox needs an energy value");
        return new Fox(at, this.traits.fox, state.energy, state.age ?? 0, this.random);
    }
  }

  /**
   * A newborn of `species` (age 0, its own death age), for animals that arrive
   * from outside the jar. A fox starts with floor(birthEnergy / 2) energy: the
   * least a fox baby can be born with.
   */
  createNewborn(species: Species, at: Position): Animal {
    switch (species) {
      case "rabbit":
        return new Rabbit(at, this.traits.rabbit, 0, this.random);
      case "fox":
        return new Fox(at, this.traits.fox, Math.floor(this.traits.fox.birthEnergy / 2), 0, this.random);
    }
  }

  static stateOf(animal: Animal): AnimalState {
    return animal instanceof Fox
      ? { species: "fox", energy: animal.energy, age: animal.age }
      : { species: animal.species, age: animal.age };
  }
}

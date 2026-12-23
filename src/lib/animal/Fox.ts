import { pick, type Random } from "../util/Random";
import type { Jar } from "../jar/Jar";
import type { Position } from "../jar/Position";
import { Animal } from "./Animal";
import type { Species } from "./interfaces/species";
import type { FoxTraits } from "./interfaces/traits";

/** Reused every turn (turns never overlap), so a turn makes no new arrays. */
const around: Position[] = [];
const prey: Position[] = [];
const free: Position[] = [];

/**
 * Hunts if it can: if a neighbouring cell holds prey, it moves there and eats
 * it (+energyGain). Otherwise it moves to a random empty neighbour (or stays
 * when boxed in) and loses 1 energy. At 0 energy it dies.
 * If it moved and has at least birthEnergy, it may (birthRate) leave a baby
 * behind; the baby takes floor(energy / 2).
 * Like every animal, it also dies of old age after deathAge turns.
 */
export class Fox extends Animal {
  readonly species = "fox" as const;

  /** What a fox eats. */
  static eats(species: Species): boolean {
    return species === "rabbit";
  }

  readonly energyGain: number;
  readonly birthEnergy: number;
  energy: number;

  constructor(
    position: Position,
    traits: FoxTraits,
    energy: number,
    age: number,
    deathAge: number | Random,
  ) {
    super(position, traits, age, deathAge);
    this.energy = energy;
    this.energyGain = traits.energyGain;
    this.birthEnergy = traits.birthEnergy;
  }

  protected behave(jar: Jar, random: Random): void {
    const destination = this.chooseDestination(jar, random);
    if (this.energy <= 0) {
      jar.remove(this); // starved
      return;
    }
    if (!destination) return; // boxed in, stays put

    const prey = jar.animalAt(destination);
    if (prey) jar.remove(prey);
    const from = this.position;
    jar.move(this, destination);

    if (this.energy >= this.birthEnergy && this.wantsToBreed(random)) {
      const babyEnergy = Math.floor(this.energy / 2);
      this.energy -= babyEnergy;
      jar.place(new Fox(from, this.traits(), babyEnergy, 0, random)); // the baby draws its own death age
    }
  }

  clone(): Fox {
    return new Fox(this.position, this.traits(), this.energy, this.age, this.deathAge);
  }

  /** Picks where to go and updates energy for eating or walking. */
  private chooseDestination(jar: Jar, random: Random): Position | null {
    // One look at the neighbours (N, E, S, W) sorts them into prey and free cells.
    prey.length = 0;
    free.length = 0;
    for (const p of jar.neighbours(this.position, around)) {
      const a = jar.animalAt(p);
      if (a === null) free.push(p);
      else if (Fox.eats(a.species)) prey.push(p);
    }
    if (prey.length > 0) {
      this.energy += this.energyGain;
      return pick(random, prey);
    }
    this.energy -= 1;
    return free.length > 0 ? pick(random, free) : null;
  }

  private traits(): FoxTraits {
    return {
      birthRate: this.birthRate,
      averageAge: this.averageAge,
      deathRandomness: this.deathRandomness,
      energyGain: this.energyGain,
      birthEnergy: this.birthEnergy,
    };
  }
}

import { chance, integerBetween, type Random } from "../util/Random";
import type { Jar } from "../jar/Jar";
import type { Position } from "../jar/Position";
import type { Species } from "./interfaces/species";
import type { AnimalTraits } from "./interfaces/traits";

/**
 * Base class of every animal in the jar (an entity: it has identity and
 * mutable state, and lives in exactly one cell of a Jar).
 *
 * Holds what all animals share: where they are, how old they are, when they
 * will die of old age and how likely they are to reproduce. Each subclass
 * decides how it moves, eats and when it may breed.
 */
export abstract class Animal {
  abstract readonly species: Species;

  /** Kept in sync by the Jar: only Jar should assign it. */
  position: Position;

  /** Turns this animal has lived. */
  age: number;

  /** Probability of reproducing when the breeding condition is met. */
  readonly birthRate: number;
  /** Typical number of turns an animal of this species lives. */
  readonly averageAge: number;
  /** How far, in turns, an animal's death age may fall from averageAge. */
  readonly deathRandomness: number;
  /**
   * This animal's own lifespan: after this many turns it dies of old age.
   * Drawn once, when the animal is created, from
   * averageAge - deathRandomness to averageAge + deathRandomness (at least 1).
   */
  readonly deathAge: number;

  /**
   * @param age Turns already taken; a newborn starts at 0.
   * @param deathAge A known death age (when copying an animal), or the Random
   *   to draw a new one from (when an animal comes into the jar).
   */
  protected constructor(
    position: Position,
    traits: AnimalTraits,
    age: number,
    deathAge: number | Random,
  ) {
    this.position = position;
    this.age = age;
    this.birthRate = traits.birthRate;
    this.averageAge = traits.averageAge;
    this.deathRandomness = traits.deathRandomness;
    this.deathAge =
      typeof deathAge === "number"
        ? deathAge
        : Animal.drawDeathAge(traits, deathAge);
  }

  /**
   * Draws a death age around averageAge. With deathRandomness 0 every animal
   * dies at exactly averageAge and no random number is consumed.
   */
  static drawDeathAge(traits: AnimalTraits, random: Random): number {
    const offset = integerBetween(
      random,
      -traits.deathRandomness,
      traits.deathRandomness,
    );
    return Math.max(1, traits.averageAge + offset);
  }

  /**
   * Take one turn, by changing `jar`. Called at most once per tick, and only
   * while the animal is alive. An animal that has already had deathAge turns
   * dies of old age; otherwise it gets one turn older and behaves.
   */
  act(jar: Jar, random: Random): void {
    if (this.age >= this.deathAge) {
      jar.remove(this); // old age
      return;
    }
    this.age += 1;
    this.behave(jar, random);
  }

  /** A copy with the same state, used when a Jar is cloned. */
  abstract clone(): Animal;

  /** The species' own turn: move, eat, reproduce or die. */
  protected abstract behave(jar: Jar, random: Random): void;

  /** Rolls against birthRate. */
  protected wantsToBreed(random: Random): boolean {
    return chance(random, this.birthRate);
  }
}

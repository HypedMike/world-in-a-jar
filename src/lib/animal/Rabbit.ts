import { pick, type Random } from "../util/Random";
import type { Jar } from "../jar/Jar";
import type { Position } from "../jar/Position";
import { Animal } from "./Animal";
import type { RabbitTraits } from "./interfaces/traits";

/** Reused every turn (turns never overlap), so a turn makes no new array. */
const free: Position[] = [];

/**
 * Moves to a random empty neighbouring cell. If it moved, it may leave a baby
 * (with probability birthRate) in the cell it left. Boxed in: it stays put.
 * Rabbits never starve; they die by being eaten or of old age.
 */
export class Rabbit extends Animal {
  readonly species = "rabbit" as const;

  constructor(
    position: Position,
    traits: RabbitTraits,
    age: number,
    deathAge: number | Random,
  ) {
    super(position, traits, age, deathAge);
  }

  protected behave(jar: Jar, random: Random): void {
    jar.emptyNeighbours(this.position, free);
    if (free.length === 0) return;

    const from = this.position;
    jar.move(this, pick(random, free));
    if (this.wantsToBreed(random)) jar.place(this.offspring(from, random));
  }

  clone(): Rabbit {
    return new Rabbit(this.position, this.traits(), this.age, this.deathAge);
  }

  /** A newborn draws its own death age. */
  private offspring(at: Position, random: Random): Rabbit {
    return new Rabbit(at, this.traits(), 0, random);
  }

  private traits(): RabbitTraits {
    return {
      birthRate: this.birthRate,
      averageAge: this.averageAge,
      deathRandomness: this.deathRandomness,
    };
  }
}

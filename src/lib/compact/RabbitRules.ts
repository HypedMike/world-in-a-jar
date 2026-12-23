import { Animal } from "../animal/Animal";
import type { RabbitTraits } from "../animal/interfaces/traits";
import { chance, pickIndex, type Random } from "../util/Random";
import type { CompactJar } from "./CompactJar";
import { CellCode } from "./constants/cellCode";
import type { SpeciesRules } from "./interfaces/speciesRules";

/** Reused every turn (turns never overlap). */
const free = new Int32Array(4);

/**
 * The rabbit's rules, shared by every rabbit (see `Rabbit` for the same rules
 * in the object model). Moves to a random empty neighbouring cell. If it
 * moved, it may leave a baby (with probability birthRate) in the cell it left.
 */
export class RabbitRules implements SpeciesRules {
  private readonly traits: RabbitTraits;

  constructor(traits: RabbitTraits) {
    this.traits = traits;
  }

  behave(jar: CompactJar, cell: number, random: Random): void {
    const n = jar.emptyNeighbours(cell, free);
    if (n === 0) return; // boxed in, stays put

    jar.move(cell, free[pickIndex(random, n)]!);
    if (chance(random, this.traits.birthRate)) {
      jar.place(cell, CellCode.RABBIT, 0, Animal.drawDeathAge(this.traits, random), 0);
    }
  }
}

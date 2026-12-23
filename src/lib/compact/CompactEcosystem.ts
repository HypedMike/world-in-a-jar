import type { SpeciesTraits } from "../animal/interfaces/traits";
import type { UpdateOrder } from "../ecosystem/interfaces/updateOrder";
import type { Random } from "../util/Random";
import type { CompactJar } from "./CompactJar";
import { fillActingOrder } from "./CompactUpdateOrder";
import { CellCode } from "./constants/cellCode";
import { FoxRules } from "./FoxRules";
import { RabbitRules } from "./RabbitRules";
import type { SpeciesRules } from "./interfaces/speciesRules";

/**
 * Advances a CompactJar by one tick, with the same rules as `Ecosystem`.
 *
 * Every animal present at the start of the tick gets one turn, in the given
 * order, as long as it is still alive when its turn comes. Babies born during
 * the tick wait until the next one.
 *
 * Without objects there is no animal identity to check, so the turn order is a
 * list of the cells that were occupied when the tick began. A cell's turn is
 * skipped if the cell is now empty (its animal was eaten or starved) or if its
 * animal already acted or was born this tick (`actedAt`). An animal only leaves
 * its cell on its own turn, so an animal that has not acted yet is always
 * still in its starting cell. That makes the result the same as the object
 * model's.
 */
export class CompactEcosystem {
  private readonly order: UpdateOrder;
  /** One shared rules object per species, indexed by CellCode. */
  private readonly rules: readonly (SpeciesRules | null)[];
  /** The acting order, reused from tick to tick. Grows to the jar's size. */
  private turns = new Int32Array(0);

  constructor(order: UpdateOrder, traits: SpeciesTraits) {
    this.order = order;
    const rules: (SpeciesRules | null)[] = [];
    rules[CellCode.EMPTY] = null;
    rules[CellCode.RABBIT] = new RabbitRules(traits.rabbit);
    rules[CellCode.FOX] = new FoxRules(traits.fox);
    this.rules = rules;
  }

  /** One tick on a copy: the jar it is given is never changed. */
  tick(jar: CompactJar, random: Random): CompactJar {
    const next = jar.clone();
    this.advance(next, random);
    return next;
  }

  /** One tick, changing `jar` in place. */
  advance(jar: CompactJar, random: Random): void {
    if (this.turns.length < jar.size) this.turns = new Int32Array(jar.size);
    const turns = this.turns;
    const count = fillActingOrder(this.order, jar, random, turns);
    const tick = jar.beginTick();
    const { species, age, deathAge, actedAt } = jar;

    for (let k = 0; k < count; k++) {
      const cell = turns[k]!;
      const code = species[cell]!;
      if (code === CellCode.EMPTY || actedAt[cell] === tick) continue;

      actedAt[cell] = tick;
      if (age[cell]! >= deathAge[cell]!) {
        jar.remove(cell); // old age
        continue;
      }
      age[cell]!++;
      this.rules[code]!.behave(jar, cell, random);
    }
  }
}

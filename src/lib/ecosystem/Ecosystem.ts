import { Jar } from "../jar/Jar";
import type { Random } from "../util/Random";
import { actingOrder } from "./UpdateOrder";
import type { UpdateOrder } from "./interfaces/updateOrder";

/**
 * Domain service: advances a jar by one tick. A toy, not biology.
 *
 * Every animal present at the start of the tick gets one turn, in the given
 * order, as long as it is still alive when its turn comes (a rabbit eaten
 * earlier in the tick is skipped). Babies born during the tick wait until
 * the next one.
 *
 * `tick` leaves its input alone and returns a changed copy. `advance` changes
 * the jar in place: same result, without copying every animal, for callers
 * that only keep the latest state (a long run on a big jar).
 */
export class Ecosystem {
  private readonly order: UpdateOrder;

  constructor(order: UpdateOrder) {
    this.order = order;
  }

  /** One tick on a copy: the jar it is given is never changed. */
  tick(jar: Jar, random: Random): Jar {
    const next = jar.clone();
    this.advance(next, random);
    return next;
  }

  /** One tick, changing `jar` in place. */
  advance(jar: Jar, random: Random): void {
    for (const animal of actingOrder(this.order, jar.animals(), random)) {
      if (jar.contains(animal)) animal.act(jar, random);
    }
  }
}

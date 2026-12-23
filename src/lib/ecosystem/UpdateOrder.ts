import type { Animal } from "../animal/Animal";
import type { Species } from "../animal/interfaces/species";
import { shuffle, type Random } from "../util/Random";
import type { UpdateOrder, OrderStrategy } from "./interfaces/updateOrder";

const speciesFirst =
  (first: Species): OrderStrategy =>
  (animals) => [...animals.filter((a) => a.species === first), ...animals.filter((a) => a.species !== first)];

const strategies: Record<UpdateOrder, OrderStrategy> = {
  "row-major": (animals) => animals.slice(),
  shuffled: (animals, random) => shuffle(random, animals),
  "rabbits-first": speciesFirst("rabbit"),
  "foxes-first": speciesFirst("fox"),
};

export function actingOrder(order: UpdateOrder, animals: readonly Animal[], random: Random): Animal[] {
  return strategies[order](animals, random);
}

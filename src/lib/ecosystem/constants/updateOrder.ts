import type { UpdateOrder } from "../interfaces/updateOrder";

/**
 * The order in which animals take their turn within one tick. Animals act in
 * place, one at a time, and see what earlier animals already did, so the
 * order is part of the rules (see docs/update-order.md).
 */
export const UPDATE_ORDERS = ["row-major", "shuffled", "rabbits-first", "foxes-first"] as const;

export const UPDATE_ORDER_LABELS: Record<UpdateOrder, string> = {
  "row-major": "Row by row (left→right, top→bottom)",
  shuffled: "Shuffled every tick",
  "rabbits-first": "All rabbits, then all foxes",
  "foxes-first": "All foxes, then all rabbits",
};

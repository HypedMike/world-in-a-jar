import type { Animal } from "../../animal/Animal";
import type { Random } from "../../util/Random";
import { UPDATE_ORDERS } from "../constants/updateOrder";

export type UpdateOrder = (typeof UPDATE_ORDERS)[number];

/** Strategy: puts the animals (given row-major) into acting order. */
export type OrderStrategy = (animals: readonly Animal[], random: Random) => Animal[];

import type { CellCode } from "../constants/cellCode";

/** One of the values of `CellCode`. */
export type CellCodeValue = (typeof CellCode)[keyof typeof CellCode];

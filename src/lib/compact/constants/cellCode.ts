import type { Species } from "../../animal/interfaces/species";
import type { CellCodeValue } from "../interfaces/cellCode";

/** What lives in a cell of a CompactJar, one byte per cell. */
export const CellCode = {
  EMPTY: 0,
  RABBIT: 1,
  FOX: 2,
} as const;

/** The code of each species. */
export const SPECIES_CODE: Readonly<Record<Species, CellCodeValue>> = {
  rabbit: CellCode.RABBIT,
  fox: CellCode.FOX,
};

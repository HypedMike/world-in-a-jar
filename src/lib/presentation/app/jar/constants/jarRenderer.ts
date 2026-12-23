import type { Species } from "../../../../animal";
import { CellKind } from "../../../simulation/constants/jarCells";
import type { CellKindCode } from "../../../simulation/interfaces/jarCells";

export const SPECIES_COLORS: Record<Species, { cell: string; line: string; label: string }> = {
  // Rabbits are cream on the dark canvas. Chart lines use CSS variables, so they follow the theme.
  rabbit: { cell: "#f1e6cf", line: "var(--rabbit)", label: "Rabbits" },
  fox: { cell: "#e2722b", line: "var(--fox)", label: "Foxes" },
};

export const SOIL = "#2f3b2a";

export const TIRED_FOX = "#8a4a24";

/** Fill colour of each `CellKind`. */
export const CELL_COLORS: Record<CellKindCode, string> = {
  [CellKind.EMPTY]: SOIL,
  [CellKind.RABBIT]: SPECIES_COLORS.rabbit.cell,
  [CellKind.FOX]: SPECIES_COLORS.fox.cell,
  [CellKind.TIRED_FOX]: TIRED_FOX,
};

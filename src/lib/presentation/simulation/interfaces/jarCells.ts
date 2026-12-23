import type { CellKind } from "../constants/jarCells";

/** What the renderer needs to draw a jar. Row-major, like the jar. */
export interface JarView {
  readonly width: number;
  readonly height: number;
  readonly cells: Uint8Array;
}

/** One of the values of `CellKind`. */
export type CellKindCode = (typeof CellKind)[keyof typeof CellKind];

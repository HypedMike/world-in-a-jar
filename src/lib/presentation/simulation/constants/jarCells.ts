/**
 * What a cell looks like on screen, one byte per cell. The worker sends the
 * page this instead of the jar itself: it is small (one byte per cell) and
 * can be transferred rather than copied.
 */
export const CellKind = {
  EMPTY: 0,
  RABBIT: 1,
  /** A fox with at least half the energy it needs to breed. */
  FOX: 2,
  TIRED_FOX: 3,
} as const;

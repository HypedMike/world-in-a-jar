export interface SimulationOptions {
  /**
   * Keep one population sample per tick in `history` (the default). Off,
   * `history` holds only the latest sample, so memory stays flat on long runs;
   * for callers that collect the samples themselves, tick by tick.
   */
  readonly keepHistory?: boolean;
}

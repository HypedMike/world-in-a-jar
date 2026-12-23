import type { PopulationSample } from "../../../application";
import type { JarView } from "./jarCells";

/** What the page sees after each load or advance of the current run. */
export interface SimulationFrame extends JarView {
  readonly tick: number;
  /**
   * The run's population so far, in tick order. Every tick of a short run; on a
   * long run, each species' lows and highs of every stretch (see
   * `HistoryDownsampler`), so its length stays bounded. The last sample is
   * always the current tick.
   */
  readonly history: readonly PopulationSample[];
  /** Ticks run for this frame (0 after a load). */
  readonly ticks: number;
  /** Time the simulation took for this frame, in ms. */
  readonly simMs: number;
}

export type FrameListener = (frame: SimulationFrame) => void;

/** Why the simulation stopped answering: a request it rejected, or a worker that failed. */
export interface SimulationError {
  readonly source: "load" | "advance" | "worker";
  readonly message: string;
}

export type ErrorListener = (error: SimulationError) => void;

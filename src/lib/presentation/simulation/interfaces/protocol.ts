import type { PopulationSample, SimulationSettings } from "../../../application";
import type { Scenario } from "../../../jar";
import type { SimulationModel } from "./simulationModel";

/**
 * Messages between the page and the simulation worker. Every request carries
 * the run it belongs to; the page starts a new run on each load (new start,
 * new settings, replay) and ignores frames from older runs.
 */
export type SimulationRequest =
  | { type: "load"; run: number; scenario: Scenario; settings: SimulationSettings; model: SimulationModel }
  | { type: "advance"; run: number; ticks: number };

/** The jar after a load or an advance. */
export interface FrameMessage {
  type: "frame";
  run: number;
  tick: number;
  width: number;
  height: number;
  /** One `CellKind` per cell. Transferred, not copied. */
  cells: Uint8Array;
  /** Population samples the page hasn't seen yet. After a load, the whole history (tick 0). */
  samples: PopulationSample[];
  /** Ticks run for this frame (0 after a load). */
  ticks: number;
  /** Time the worker spent on this request, in ms. */
  simMs: number;
}

export type SimulationResponse =
  | FrameMessage
  | { type: "error"; run: number; request: SimulationRequest["type"]; message: string };

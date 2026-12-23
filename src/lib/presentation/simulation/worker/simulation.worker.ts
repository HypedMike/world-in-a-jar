/**
 * Runs the simulation off the page's main thread. All the logic is in
 * `SimulationHost`; this file only connects it to the worker's messages.
 */
import { mulberry32 } from "../../../util/Mulberry32";
import type { SimulationRequest } from "../interfaces/protocol";
import { SimulationHost } from "../SimulationHost";

const host = new SimulationHost(mulberry32);

self.onmessage = (e: MessageEvent<SimulationRequest>) => {
  const { message, transfer } = host.handle(e.data);
  self.postMessage(message, { transfer });
};

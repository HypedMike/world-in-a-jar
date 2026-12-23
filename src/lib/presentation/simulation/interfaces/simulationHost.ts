import type { SimulationResponse } from "./protocol";

export interface HostReply {
  message: SimulationResponse;
  transfer: Transferable[];
}

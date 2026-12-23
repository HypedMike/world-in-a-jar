import type { SimulationRequest, SimulationResponse } from "../interfaces/protocol";
import { SimulationClient } from "../SimulationClient";

/** Runs the simulation in a Web Worker, off the main thread. */
export class WorkerSimulationClient extends SimulationClient {
  private readonly createWorker: () => Worker;
  /** Started by the first request, and again by the first one after `dispose`. */
  private worker: Worker | null = null;

  constructor(createWorker: () => Worker) {
    super();
    this.createWorker = createWorker;
  }

  protected send(request: SimulationRequest): void {
    this.worker ??= this.start();
    this.worker.postMessage(request);
  }

  protected release(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private start(): Worker {
    const worker = this.createWorker();
    worker.onmessage = (e: MessageEvent<SimulationResponse>) => this.receive(e.data);
    worker.onerror = (e) => {
      console.error("Simulation worker error:", e.message);
      // The worker won't answer what it was sent. Drop it, so the next request
      // starts a fresh one, and stop waiting for the lost answers.
      if (this.worker !== worker) return; // already replaced or disposed
      worker.terminate();
      this.worker = null;
      this.fail(e.message || "The simulation worker failed to start.");
    };
    return worker;
  }
}

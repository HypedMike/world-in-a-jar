import type { SimulationSettings } from "../../application";
import type { Scenario } from "../../jar";
import type { RandomFactory } from "../../util/Random";
import type { SimulationRequest, SimulationResponse } from "./interfaces/protocol";
import { SimulationHost } from "./SimulationHost";
import { HistoryDownsampler } from "./HistoryDownsampler";
import type { SimulationFrame, FrameListener, ErrorListener, SimulationError } from "./interfaces/simulationClient";
import type { SimulationModel } from "./interfaces/simulationModel";

/**
 * The page's side of the simulation. The simulation runs elsewhere (in a worker,
 * or on the page's thread); requests are answered in order, and answers for
 * an older run are dropped.
 */
export abstract class SimulationClient {
  private run = 0;
  /** Loads and advances sent but not answered yet. */
  private pending = 0;
  /** The run's history, downsampled as it arrives so long runs stay cheap. */
  private history = new HistoryDownsampler();
  private readonly listeners = new Set<FrameListener>();
  private readonly errorListeners = new Set<ErrorListener>();

  /** True while a load or advance is being worked on. The play loop waits for it. */
  get busy(): boolean {
    return this.pending > 0;
  }

  /** Starts a new run of `scenario` from tick 0, on the given model. */
  load(scenario: Scenario, settings: SimulationSettings, model: SimulationModel): void {
    this.run++;
    this.history = new HistoryDownsampler();
    this.pending++;
    this.send({ type: "load", run: this.run, scenario, settings, model });
  }

  advance(ticks: number): void {
    this.pending++;
    this.send({ type: "advance", run: this.run, ticks });
  }

  onFrame(listener: FrameListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Called when a request of the current run fails, or the simulation itself fails. */
  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  /**
   * Frees the simulation and forgets the run. The client stays usable: the next
   * `load` starts a fresh one, so the page can switch between clients.
   */
  dispose(): void {
    this.run++;
    this.pending = 0;
    this.history = new HistoryDownsampler();
    this.release();
  }

  protected abstract release(): void;

  protected abstract send(request: SimulationRequest): void;

  /**
   * The simulation itself failed (for example, the worker didn't start) and will
   * answer none of the requests sent so far. Clears `busy` so the play loop isn't
   * stuck waiting, and tells the page.
   */
  protected fail(message: string): void {
    this.pending = 0;
    this.report({ source: "worker", message });
  }

  protected receive(response: SimulationResponse): void {
    switch (response.type) {
      case "frame": {
        this.pending--;
        if (response.run !== this.run) return; // an older run
        for (const s of response.samples) this.history.add(s);
        const { width, height, cells, tick, ticks, simMs } = response;
        const frame: SimulationFrame = { width, height, cells, tick, ticks, simMs, history: this.history.samples() };
        this.listeners.forEach((l) => l(frame));
        return;
      }
      case "error": {
        this.pending--;
        console.error(`Simulation ${response.request} failed: ${response.message}`);
        if (response.run !== this.run) return; // an older run
        this.report({ source: response.request, message: response.message });
        return;
      }
    }
  }

  private report(error: SimulationError): void {
    this.errorListeners.forEach((l) => l(error));
  }
}

/**
 * Runs the simulation on the calling thread, answering asynchronously like a
 * worker would. A long tick blocks the page. Also used by tests.
 */
export class InProcessSimulationClient extends SimulationClient {
  private readonly randomFactory: RandomFactory;
  private host: SimulationHost | null = null;

  constructor(randomFactory: RandomFactory) {
    super();
    this.randomFactory = randomFactory;
  }

  protected send(request: SimulationRequest): void {
    const host = (this.host ??= new SimulationHost(this.randomFactory));
    const { message } = host.handle(request);
    queueMicrotask(() => {
      // Dropped if the client was disposed in the meantime.
      if (this.host === host) this.receive(message);
    });
  }

  protected release(): void {
    this.host = null;
  }
}

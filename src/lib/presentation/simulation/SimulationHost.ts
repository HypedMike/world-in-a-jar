import { CompactSimulation, Simulation, type PopulationSample } from "../../application";
import type { RandomFactory } from "../../util/Random";
import { encodeCells, encodeCompactCells } from "./JarCells";
import type { FrameMessage, SimulationRequest } from "./interfaces/protocol";
import type { HostReply } from "./interfaces/simulationHost";

/**
 * The worker's side: owns the running simulation (on the object model or the
 * compact model) and answers requests.
 * Plain class with no worker APIs, so it runs (and is tested) anywhere.
 */
export class SimulationHost {
  private readonly randomFactory: RandomFactory;
  private readonly now: () => number;
  private sim: Simulation | CompactSimulation | null = null;
  private run = 0;

  constructor(randomFactory: RandomFactory, now: () => number = () => performance.now()) {
    this.randomFactory = randomFactory;
    this.now = now;
  }

  /** Never throws: a failure is answered with an "error" message. */
  handle(request: SimulationRequest): HostReply {
    try {
      return this.answer(request);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return { message: { type: "error", run: request.run, request: request.type, message }, transfer: [] };
    }
  }

  private answer(request: SimulationRequest): HostReply {
    const start = this.now();
    switch (request.type) {
      case "load": {
        // The page keeps the history, so the simulation here keeps only the latest sample.
        const options = { keepHistory: false };
        const sim =
          request.model === "compact"
            ? new CompactSimulation(request.scenario, request.settings, this.randomFactory, options)
            : new Simulation(request.scenario, request.settings, this.randomFactory, options);
        this.sim = sim;
        this.run = request.run;
        return this.frame(0, this.now() - start, [sim.history[0]!]);
      }
      case "advance": {
        const sim = this.current();
        const samples: PopulationSample[] = [];
        for (let i = 0; i < request.ticks; i++) {
          sim.tick();
          samples.push(sim.history[0]!);
        }
        return this.frame(request.ticks, this.now() - start, samples);
      }
    }
  }

  private frame(ticks: number, simMs: number, samples: PopulationSample[]): HostReply {
    const sim = this.current();
    const cells =
      sim instanceof CompactSimulation
        ? encodeCompactCells(sim.jar, sim.settings.traits.fox.birthEnergy)
        : encodeCells(sim.jar);
    const message: FrameMessage = {
      type: "frame",
      run: this.run,
      tick: sim.ticks,
      width: sim.jar.width,
      height: sim.jar.height,
      cells,
      samples,
      ticks,
      simMs,
    };
    return { message, transfer: [cells.buffer] };
  }

  private current(): Simulation | CompactSimulation {
    if (!this.sim) throw new Error("No simulation loaded");
    return this.sim;
  }
}

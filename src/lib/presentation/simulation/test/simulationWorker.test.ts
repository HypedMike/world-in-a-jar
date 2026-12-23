import { describe, expect, it } from "vitest";
import { CompactSimulation, DEFAULT_SETTINGS, Simulation } from "../../../application";
import { PRESET_SCENARIOS } from "../../app/constants/presetScenarios";
import { mulberry32 } from "../../../util/Mulberry32";
import { CellKind } from "../constants/jarCells";
import { encodeCells, encodeCompactCells } from "../JarCells";
import type { FrameMessage } from "../interfaces/protocol";
import { InProcessSimulationClient } from "../SimulationClient";
import { WorkerSimulationClient } from "../worker/WorkerSimulationClient";
import type { SimulationError, SimulationFrame } from "../interfaces/simulationClient";
import { SimulationHost } from "../SimulationHost";
import type { Scenario } from "../../../jar";
import { jarFrom } from "../../../../testing/helpers";

const scenario = PRESET_SCENARIOS[0]!;
const settings = DEFAULT_SETTINGS;
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("encodeCells", () => {
  it("gives one kind per cell, foxes split by energy", () => {
    // birthEnergy is 10 in the default traits, so 5+ energy is rested.
    const jar = jarFrom(["r.9", "1.."]);
    expect([...encodeCells(jar)]).toEqual([
      CellKind.RABBIT,
      CellKind.EMPTY,
      CellKind.FOX,
      CellKind.TIRED_FOX,
      CellKind.EMPTY,
      CellKind.EMPTY,
    ]);
  });
});

describe("SimulationHost", () => {
  it("runs exactly the same simulation as on the main thread", () => {
    const host = new SimulationHost(mulberry32);
    const load = host.handle({ type: "load", run: 1, scenario, settings, model: "objects" }).message as FrameMessage;
    const a = host.handle({ type: "advance", run: 1, ticks: 20 }).message as FrameMessage;
    const b = host.handle({ type: "advance", run: 1, ticks: 5 }).message as FrameMessage;

    const expected = new Simulation(scenario, settings, mulberry32).runFor(25);
    expect([...load.samples, ...a.samples, ...b.samples]).toEqual(expected.history);
    expect(b.tick).toBe(25);
    expect(b.ticks).toBe(5);
    expect(b.cells).toEqual(encodeCells(expected.jar));
  });

  it("runs the compact model when asked, with the same frames as the object model", () => {
    const objects = new SimulationHost(mulberry32);
    const compact = new SimulationHost(mulberry32);
    objects.handle({ type: "load", run: 1, scenario, settings, model: "objects" });
    compact.handle({ type: "load", run: 1, scenario, settings, model: "compact" });
    const a = objects.handle({ type: "advance", run: 1, ticks: 30 }).message as FrameMessage;
    const b = compact.handle({ type: "advance", run: 1, ticks: 30 }).message as FrameMessage;
    expect(b.samples).toEqual(a.samples);
    expect(b.cells).toEqual(a.cells);

    const sim = new CompactSimulation(scenario, settings, mulberry32).runFor(30);
    expect(b.cells).toEqual(encodeCompactCells(sim.jar, settings.traits.fox.birthEnergy));
  });

  it("sends only new samples, and the whole history again after a load", () => {
    const host = new SimulationHost(mulberry32);
    host.handle({ type: "load", run: 1, scenario, settings, model: "objects" });
    const a = host.handle({ type: "advance", run: 1, ticks: 3 }).message as FrameMessage;
    expect(a.samples.map((s) => s.tick)).toEqual([1, 2, 3]);
    const reload = host.handle({ type: "load", run: 2, scenario, settings, model: "objects" }).message as FrameMessage;
    expect(reload.run).toBe(2);
    expect(reload.samples.map((s) => s.tick)).toEqual([0]);
  });

  it("transfers the cell buffer", () => {
    const host = new SimulationHost(mulberry32);
    const { message, transfer } = host.handle({ type: "load", run: 1, scenario, settings, model: "objects" });
    expect(transfer).toEqual([(message as FrameMessage).cells.buffer]);
  });

  it("answers a failure with an error instead of throwing", () => {
    const host = new SimulationHost(mulberry32);
    const { message } = host.handle({ type: "advance", run: 1, ticks: 1 });
    expect(message).toMatchObject({ type: "error", request: "advance", message: "No simulation loaded" });
  });
});

describe("SimulationClient", () => {
  const frames = (client: InProcessSimulationClient) => {
    const seen: SimulationFrame[] = [];
    client.onFrame((f) => seen.push(f));
    return seen;
  };

  it("is busy until the worker answers", async () => {
    const client = new InProcessSimulationClient(mulberry32);
    const seen = frames(client);
    client.load(scenario, settings, "objects");
    expect(client.busy).toBe(true);
    await flush();
    expect(client.busy).toBe(false);
    expect(seen).toHaveLength(1);
    expect(seen[0]!.tick).toBe(0);
  });

  it("builds the run's history from the frames", async () => {
    const client = new InProcessSimulationClient(mulberry32);
    const seen = frames(client);
    client.load(scenario, settings, "objects");
    client.advance(4);
    client.advance(6);
    await flush();
    const last = seen[seen.length - 1]!;
    expect(last.tick).toBe(10);
    expect(last.history).toEqual(new Simulation(scenario, settings, mulberry32).runFor(10).history);
  });

  it("drops frames from a run that was replaced", async () => {
    const client = new InProcessSimulationClient(mulberry32);
    const seen = frames(client);
    client.load(scenario, settings, "objects");
    client.advance(5);
    client.load(scenario, settings, "objects"); // replay before the answers arrive
    await flush();
    expect(seen.map((f) => f.tick)).toEqual([0]);
    expect(seen[0]!.history.map((s) => s.tick)).toEqual([0]);
    expect(client.busy).toBe(false);
  });

  it("stops being busy when a request fails", async () => {
    const broken: Scenario = { ...scenario, snapshot: { width: 2, height: 2, cells: [] } };
    const client = new InProcessSimulationClient(mulberry32);
    const errors: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => void errors.push(args);
    try {
      client.load(broken, settings, "objects");
      await flush();
    } finally {
      console.error = original;
    }
    expect(client.busy).toBe(false);
    expect(errors).toHaveLength(1);
  });

  it("passes a failed request of the current run to the error listeners", async () => {
    const broken: Scenario = { ...scenario, snapshot: { width: 2, height: 2, cells: [] } };
    const client = new InProcessSimulationClient(mulberry32);
    const seen: SimulationError[] = [];
    client.onError((e) => seen.push(e));
    const original = console.error;
    console.error = () => {};
    try {
      client.load(broken, settings, "objects");
      client.load(broken, settings, "objects"); // the first failure is for an older run
      await flush();
    } finally {
      console.error = original;
    }
    expect(seen).toHaveLength(1);
    expect(seen[0]!.source).toBe("load");
  });

  it("recovers when the worker fails: not busy, error reported, next request starts a new worker", () => {
    const workers: { terminated: boolean; onerror: ((e: { message: string }) => void) | null }[] = [];
    const client = new WorkerSimulationClient(() => {
      const worker = {
        terminated: false,
        onerror: null as ((e: { message: string }) => void) | null,
        postMessage() {},
        terminate: () => void (worker.terminated = true),
      };
      workers.push(worker);
      return worker as unknown as Worker;
    });
    const seen: SimulationError[] = [];
    client.onError((e) => seen.push(e));
    client.load(scenario, settings, "objects");
    expect(client.busy).toBe(true);

    const original = console.error;
    console.error = () => {};
    try {
      workers[0]!.onerror!({ message: "failed to load script" });
    } finally {
      console.error = original;
    }
    expect(client.busy).toBe(false);
    expect(seen).toEqual([{ source: "worker", message: "failed to load script" }]);
    expect(workers[0]!.terminated).toBe(true);

    client.load(scenario, settings, "objects");
    expect(workers).toHaveLength(2);
  });
});

describe("SimulationClient dispose", () => {
  it("drops the pending answer, and a later load starts again", async () => {
    const client = new InProcessSimulationClient(mulberry32);
    const ticks: number[] = [];
    client.onFrame((f) => ticks.push(f.tick));
    client.load(scenario, settings, "objects");
    client.advance(3);
    client.dispose();
    expect(client.busy).toBe(false);
    client.load(scenario, settings, "objects");
    await flush();
    expect(ticks).toEqual([0]);
  });

  it("terminates the worker and starts a new one on the next request", () => {
    const workers: { terminated: boolean }[] = [];
    const client = new WorkerSimulationClient(() => {
      const worker = { terminated: false, postMessage() {}, terminate: () => void (worker.terminated = true) };
      workers.push(worker);
      return worker as unknown as Worker;
    });
    expect(workers).toHaveLength(0);
    client.load(scenario, settings, "objects");
    client.advance(1);
    client.dispose();
    client.load(scenario, settings, "objects");
    expect(workers.map((w) => w.terminated)).toEqual([true, false]);
  });
});

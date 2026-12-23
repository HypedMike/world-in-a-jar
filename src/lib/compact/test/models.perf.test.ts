/**
 * Object model against compact model, on the two biggest presets: `pnpm bench`.
 * Skipped by `pnpm test` (it takes a while and only prints numbers).
 *
 * For each model it prints: the time to load the scenario, the median time of
 * one tick, and the memory the simulation holds at the end: the JS heap plus
 * array buffers (where typed arrays keep their data) with the simulation
 * alive, minus the same after dropping it. Both are read after a garbage
 * collection, so it needs `--expose-gc`, which `pnpm bench` passes.
 */
import { describe, expect, it } from "vitest";
import { CompactSimulation, DEFAULT_SETTINGS, Simulation } from "../../application";
import { PRESET_SCENARIOS } from "../../presentation/app/constants/presetScenarios";
import { mulberry32 } from "../../util/Mulberry32";

const node = (
  globalThis as {
    process?: { env: Record<string, string | undefined>; memoryUsage(): { heapUsed: number; arrayBuffers: number } };
  }
).process;
const gc = (globalThis as { gc?: () => void }).gc;
const memoryMB = () => {
  gc?.();
  gc?.();
  const m = node?.memoryUsage();
  return m ? (m.heapUsed + m.arrayBuffers) / 2 ** 20 : 0;
};
const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const runs = [
  { scenario: PRESET_SCENARIOS[2]!, ticks: 200 }, // State jar, 180×180
  { scenario: PRESET_SCENARIOS[3]!, ticks: 30 }, // World jar, 1000×1000
];
const models = {
  objects: () => Simulation,
  compact: () => CompactSimulation,
};

describe.skipIf(!node?.env.BENCH)("object model vs compact model", () => {
  for (const { scenario, ticks } of runs) {
    it(`${scenario.name}, ${ticks} ticks`, { timeout: 600_000 }, () => {
      const rows: Record<string, string>[] = [];
      const histories: unknown[] = [];
      for (const [name, model] of Object.entries(models)) {
        const Model = model();
        let start = performance.now();
        let sim: InstanceType<typeof Model> | null = new Model(scenario, DEFAULT_SETTINGS, mulberry32);
        const loadMs = performance.now() - start;
        const tickMs: number[] = [];
        for (let t = 0; t < ticks; t++) {
          start = performance.now();
          sim.tick();
          tickMs.push(performance.now() - start);
        }
        const history = sim.history;
        histories.push(history);
        const withSim = memoryMB();
        sim = null; // the history is kept in both cases, so it is not counted
        const heldMB = withSim - memoryMB();
        const last = history[history.length - 1]!;
        rows.push({
          model: name,
          "load (ms)": loadMs.toFixed(1),
          "median tick (ms)": median(tickMs).toFixed(2),
          "total ticks (ms)": tickMs.reduce((a, b) => a + b, 0).toFixed(0),
          "memory held at the end (MB)": gc ? heldMB.toFixed(1) : "run with --expose-gc",
          "rabbits / foxes at the end": `${last.rabbit} / ${last.fox}`,
        });
      }
      console.log(`\n${scenario.name}, ${ticks} ticks`);
      console.table(rows);
      expect(histories[1]).toEqual(histories[0]); // same run on both models
    });
  }
});

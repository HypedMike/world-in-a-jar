import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, Simulation, type PopulationSample } from "../../../application";
import { PRESET_SCENARIOS } from "../../app/constants/presetScenarios";
import { mulberry32 } from "../../../util/Mulberry32";
import { HistoryDownsampler } from "../HistoryDownsampler";
import { MAX_HISTORY_BUCKETS } from "../constants/historyDownsampler";
import { InProcessSimulationClient } from "../SimulationClient";
import type { SimulationFrame } from "../interfaces/simulationClient";

const scenario = PRESET_SCENARIOS[0]!;
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A smooth wave per species, with one spike and one crash hidden inside it. */
function wave(length: number): PopulationSample[] {
  return Array.from({ length }, (_, tick) => ({
    tick,
    rabbit: tick === 61_234 ? 5000 : Math.round(500 + 300 * Math.sin(tick / 1000)),
    fox: tick === 47_001 ? 0 : Math.round(200 + 100 * Math.cos(tick / 700)),
  }));
}

function downsample(samples: readonly PopulationSample[], maxBuckets?: number): PopulationSample[] {
  const d = new HistoryDownsampler(maxBuckets);
  for (const s of samples) d.add(s);
  return d.samples();
}

describe("HistoryDownsampler", () => {
  it("keeps every sample of a short run", () => {
    const samples = wave(256);
    expect(downsample(samples, 256)).toEqual(samples);
  });

  it("keeps a long run bounded, in order, with its ends, spike and crash", () => {
    const samples = wave(100_000);
    const kept = downsample(samples, 64);
    expect(kept.length).toBeLessThanOrEqual(4 * 64 + 2);
    expect(kept[0]!.tick).toBe(0);
    expect(kept[kept.length - 1]!.tick).toBe(99_999);
    expect(kept.map((s) => s.tick)).toEqual([...kept.map((s) => s.tick)].sort((a, b) => a - b));
    expect(kept.map((s) => s.tick)).toEqual(expect.arrayContaining([61_234, 47_001]));
  });

  it("keeps each stretch's true low and high, the same as reducing the whole history", () => {
    const samples = wave(10_000);
    const kept = downsample(samples, 16);
    // 10,000 ticks in at most 16 buckets: the width doubled up to 1024.
    const width = 1024;
    for (let start = 0; start < samples.length; start += width) {
      const stretch = samples.slice(start, start + width);
      const inStretch = kept.filter((s) => s.tick >= start && s.tick < start + width);
      for (const species of ["rabbit", "fox"] as const) {
        const values = stretch.map((s) => s[species]);
        const keptValues = inStretch.map((s) => s[species]);
        expect(Math.min(...keptValues)).toBe(Math.min(...values));
        expect(Math.max(...keptValues)).toBe(Math.max(...values));
      }
    }
  });
});

describe("Simulation keepHistory: false", () => {
  it("runs the same simulation but keeps only the latest sample", () => {
    const full = new Simulation(scenario, DEFAULT_SETTINGS, mulberry32).runFor(50);
    const lean = new Simulation(scenario, DEFAULT_SETTINGS, mulberry32, { keepHistory: false }).runFor(50);
    expect(lean.history).toEqual([full.history[50]]);
    expect(lean.jar.toSnapshot()).toEqual(full.jar.toSnapshot());
  });
});

describe("SimulationClient history on a long run", () => {
  it("stays bounded and ends at the current tick", async () => {
    const client = new InProcessSimulationClient(mulberry32);
    let last: SimulationFrame | null = null;
    client.onFrame((f) => (last = f));
    client.load(scenario, DEFAULT_SETTINGS, "objects");
    for (let i = 0; i < 20; i++) client.advance(100);
    await flush();
    const frame = last as SimulationFrame | null;
    expect(frame!.tick).toBe(2000);
    expect(frame!.history.length).toBeLessThanOrEqual(4 * MAX_HISTORY_BUCKETS + 2);
    expect(frame!.history[frame!.history.length - 1]!.tick).toBe(2000);
  });
});

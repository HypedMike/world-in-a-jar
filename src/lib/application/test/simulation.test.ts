import { describe, expect, it } from "vitest";
import {
  CompactSimulation,
  DEFAULT_SETTINGS,
  Simulation,
  historiesToCsv,
  summarize,
  withAverageAge,
  withDeathRandomness,
} from "..";
import { PRESET_SCENARIOS } from "../../presentation/app/constants/presetScenarios";
import { mulberry32 } from "../../util/Mulberry32";
import { preset } from "../../../testing/helpers";

const meadow = preset("Town jar");

describe("Simulation (replay)", () => {
  it("the same scenario and settings give identical histories", () => {
    const a = new Simulation(meadow, DEFAULT_SETTINGS, mulberry32).runFor(200);
    const b = new Simulation(meadow, DEFAULT_SETTINGS, mulberry32).runFor(200);
    expect(a.history).toEqual(b.history);
    expect(a.jar.toSnapshot()).toEqual(b.jar.toSnapshot());
  });

  it("replay() goes back to the exact start", () => {
    const sim = new Simulation(meadow, DEFAULT_SETTINGS, mulberry32).runFor(50);
    const first = sim.history.slice();
    sim.replay();
    sim.runFor(50);
    expect(sim.history).toEqual(first);
  });
});

describe("the start the app opens on", () => {
  it("is the 120x120 Region jar, with a rabbit birth chance of 0.2", () => {
    const { name, snapshot } = PRESET_SCENARIOS[0]!;
    expect(name).toBe("Region jar (120x120)");
    expect([snapshot.width, snapshot.height, snapshot.cells.length]).toEqual([120, 120, 14_400]);
    expect(DEFAULT_SETTINGS.traits.rabbit.birthRate).toBe(0.2);
  });

  it("keeps both species alive for 1000 ticks on the default settings, in both models", () => {
    const objects = new Simulation(PRESET_SCENARIOS[0]!, DEFAULT_SETTINGS, mulberry32).runFor(1000);
    const compact = new CompactSimulation(PRESET_SCENARIOS[0]!, DEFAULT_SETTINGS, mulberry32).runFor(1000);
    expect(summarize(objects.history).extinctAt).toEqual({ rabbit: null, fox: null });
    expect(compact.history).toEqual(objects.history);
  });
});

describe("PopulationHistory", () => {
  it("exports CSV with one column per run and species", () => {
    const sim = new Simulation(meadow, DEFAULT_SETTINGS, mulberry32).runFor(2);
    const csv = historiesToCsv([{ label: "A", history: sim.history }]).split("\n");
    expect(csv[0]).toBe("tick,A rabbit,A fox");
    expect(csv).toHaveLength(4);
  });

  it("summarizes a very long history without overflowing the stack", () => {
    const history = Array.from({ length: 300_000 }, (_, tick) => ({
      tick,
      rabbit: tick === 123_456 ? 999 : 5,
      fox: tick >= 200_000 ? 0 : 1,
    }));
    const summary = summarize(history);
    expect(summary.peak).toEqual({ rabbit: 999, fox: 1 });
    expect(summary.final).toEqual({ rabbit: 5, fox: 0 });
    expect(summary.extinctAt).toEqual({ rabbit: null, fox: 200_000 });
  });
});

describe("lifespan settings", () => {
  it("withAverageAge changes one species only", () => {
    const s = withAverageAge(DEFAULT_SETTINGS, "fox", 99);
    expect(s.traits.fox.averageAge).toBe(99);
    expect(s.traits.rabbit).toEqual(DEFAULT_SETTINGS.traits.rabbit);
  });

  it("withDeathRandomness changes every species", () => {
    const s = withDeathRandomness(DEFAULT_SETTINGS, 12);
    expect(s.traits.rabbit.deathRandomness).toBe(12);
    expect(s.traits.fox.deathRandomness).toBe(12);
  });

  it("replay() draws the same death ages again", () => {
    const sim = new Simulation(meadow, DEFAULT_SETTINGS, mulberry32);
    const first = sim.jar.animals().map((a) => a.deathAge);
    sim.runFor(10).replay();
    expect(sim.jar.animals().map((a) => a.deathAge)).toEqual(first);
  });
});

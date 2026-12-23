import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  Simulation,
  historiesToCsv,
  summarize,
  withAverageAge,
  withDeathRandomness,
} from "..";
import { PRESET_SCENARIOS } from "../../presentation/app/constants/presetScenarios";
import { mulberry32 } from "../../util/Mulberry32";

const meadow = PRESET_SCENARIOS[0]!;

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

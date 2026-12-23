import { describe, expect, it } from "vitest";
import { CellCode, CompactEcosystem, CompactJar } from "..";
import { DEFAULT_TRAITS, type SpeciesTraits } from "../../animal";
import { CompactSimulation, DEFAULT_SETTINGS, Simulation, type SimulationSettings } from "../../application";
import { UPDATE_ORDERS, type UpdateOrder } from "../../ecosystem";
import { JarTextFormat } from "../../jar/JarTextFormat";
import { PRESET_SCENARIOS } from "../../presentation/app/constants/presetScenarios";
import { Mulberry32, mulberry32 } from "../../util/Mulberry32";
import { HAND_TRAITS, tickRows } from "../../../testing/helpers";

function compactTickRows(rows: string[], order: UpdateOrder, traits: SpeciesTraits = HAND_TRAITS): string[] {
  const jar = CompactJar.fromSnapshot(JarTextFormat.parse(rows), traits, new Mulberry32(0));
  return JarTextFormat.format(new CompactEcosystem(order, traits).tick(jar, new Mulberry32(0)).toSnapshot());
}

describe("compact model: hand-worked update (docs/hand-worked-update.md)", () => {
  it("row-major: the rabbit acts first and escapes, the fox follows", () => {
    expect(compactTickRows([".r3"], "row-major")).toEqual(["r2."]);
  });

  it("foxes-first: the fox acts first and eats the rabbit", () => {
    expect(compactTickRows([".r3"], "foxes-first")).toEqual([".7."]);
  });

  it("a rabbit eaten before its turn does not act", () => {
    const traits = { ...DEFAULT_TRAITS, rabbit: { ...DEFAULT_TRAITS.rabbit, birthRate: 1 } };
    expect(compactTickRows(["3r."], "row-major", traits)).toEqual([".7."]);
  });

  it("a newborn waits until the next tick", () => {
    const traits = { ...HAND_TRAITS, rabbit: { ...HAND_TRAITS.rabbit, birthRate: 1 } };
    // The rabbit moves right and leaves a baby behind; the baby does not move.
    expect(compactTickRows(["r.."], "row-major", traits)).toEqual(["rr."]);
  });

  it.each([
    [["r.3", "...", "1r9"]],
    [["r33r", "r..r", "9rr1"]],
    [["....", ".rr.", ".r3.", "...."]],
  ])("gives the same tick as the object model: %j", (rows) => {
    for (const order of UPDATE_ORDERS) {
      expect(compactTickRows(rows, order, DEFAULT_TRAITS)).toEqual(tickRows(rows, order, DEFAULT_TRAITS));
    }
  });
});

describe("compact model gives exactly the same runs as the object model", () => {
  const variants: [string, SimulationSettings][] = [
    ["default traits", DEFAULT_SETTINGS],
    ["no death randomness, rabbits always breed", {
      ...DEFAULT_SETTINGS,
      traits: {
        rabbit: { ...DEFAULT_TRAITS.rabbit, birthRate: 1, deathRandomness: 0 },
        fox: { ...DEFAULT_TRAITS.fox, deathRandomness: 0 },
      },
    }],
    ["short lives", {
      ...DEFAULT_SETTINGS,
      traits: {
        rabbit: { ...DEFAULT_TRAITS.rabbit, averageAge: 5, deathRandomness: 3 },
        fox: { ...DEFAULT_TRAITS.fox, averageAge: 8, birthRate: 0.5 },
      },
    }],
  ];

  for (const order of UPDATE_ORDERS) {
    for (const [name, base] of variants) {
      it(`${order}, ${name}: same history and same jar for 150 ticks`, () => {
        const settings = { ...base, order };
        for (const scenario of PRESET_SCENARIOS.slice(0, 2)) {
          const objects = new Simulation(scenario, settings, mulberry32).runFor(150);
          const compact = new CompactSimulation(scenario, settings, mulberry32).runFor(150);
          expect(compact.history).toEqual(objects.history);
          expect(compact.jar.toSnapshot()).toEqual(objects.jar.toSnapshot());
        }
      });
    }
  }

  it("draws the same death ages when a scenario is loaded", () => {
    const scenario = PRESET_SCENARIOS[0]!;
    const objects = new Simulation(scenario, DEFAULT_SETTINGS, mulberry32);
    const compact = new CompactSimulation(scenario, DEFAULT_SETTINGS, mulberry32);
    const deathAges = objects.jar.animals().map((a) => a.deathAge);
    const compactDeathAges = [...compact.jar.deathAge].filter((_, i) => !compact.jar.isEmpty(i));
    expect(compactDeathAges).toEqual(deathAges);
  });

  it("replay() goes back to the exact start", () => {
    const sim = new CompactSimulation(PRESET_SCENARIOS[0]!, DEFAULT_SETTINGS, mulberry32).runFor(50);
    const first = sim.history.slice();
    sim.replay();
    sim.runFor(50);
    expect(sim.history).toEqual(first);
  });
});

describe("CompactJar", () => {
  it("keeps the population counts in step with the cells", () => {
    const jar = CompactJar.fromSnapshot(PRESET_SCENARIOS[1]!.snapshot, DEFAULT_TRAITS, new Mulberry32(1));
    const ecosystem = new CompactEcosystem("shuffled", DEFAULT_TRAITS);
    const random = new Mulberry32(2);
    for (let t = 0; t < 100; t++) {
      ecosystem.advance(jar, random);
      let rabbits = 0;
      let foxes = 0;
      for (let i = 0; i < jar.size; i++) {
        if (jar.species[i] === CellCode.RABBIT) rabbits++;
        if (jar.species[i] === CellCode.FOX) {
          foxes++;
          expect(jar.energy[i]).toBeGreaterThan(0);
        }
      }
      expect(jar.population()).toEqual({ rabbit: rabbits, fox: foxes });
    }
  });

  it("tick() leaves its input alone; clone() is a deep copy", () => {
    const jar = CompactJar.fromSnapshot(PRESET_SCENARIOS[0]!.snapshot, DEFAULT_TRAITS, new Mulberry32(1));
    const before = jar.toSnapshot();
    const next = new CompactEcosystem("row-major", DEFAULT_TRAITS).tick(jar, new Mulberry32(1));
    expect(jar.toSnapshot()).toEqual(before);
    expect(next.toSnapshot()).not.toEqual(before);
  });

  it("finds neighbours N, E, S, W and stops at the walls", () => {
    const jar = new CompactJar(3, 3);
    const out = new Int32Array(4);
    expect([...out.subarray(0, jar.neighbours(jar.cellAt(1, 1), out))]).toEqual([1, 5, 7, 3]);
    expect([...out.subarray(0, jar.neighbours(jar.cellAt(0, 0), out))]).toEqual([1, 3]);
    expect([...out.subarray(0, jar.neighbours(jar.cellAt(2, 2), out))]).toEqual([5, 7]);
  });

  it("refuses impossible changes", () => {
    const jar = new CompactJar(2, 1);
    jar.place(0, CellCode.RABBIT, 0, 10, 0);
    expect(() => jar.place(0, CellCode.FOX, 0, 10, 5)).toThrow(/occupied/);
    expect(() => jar.move(1, 0)).toThrow(/No animal/);
    expect(() => jar.remove(1)).toThrow(/No animal/);
    expect(() => jar.cellAt(2, 0)).toThrow(/outside/);
    expect(() =>
      CompactJar.fromSnapshot({ width: 1, height: 1, cells: [{ species: "fox" }] }, DEFAULT_TRAITS, new Mulberry32(0)),
    ).toThrow(/energy/);
  });
});

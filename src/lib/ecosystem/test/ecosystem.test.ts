import { describe, expect, it } from "vitest";
import { DEFAULT_TRAITS } from "../../animal";
import { Ecosystem, UPDATE_ORDERS } from "..";
import { Mulberry32 } from "../../util/Mulberry32";
import { PRESET_SCENARIOS } from "../../presentation/app/constants/presetScenarios";
import { populateJar } from "../../jar";
import { tickRows } from "../../../testing/helpers";

describe("hand-worked update (docs/hand-worked-update.md)", () => {
  it("row-major: the rabbit acts first and escapes, the fox follows", () => {
    expect(tickRows([".r3"], "row-major")).toEqual(["r2."]);
  });

  it("foxes-first: the fox acts first and eats the rabbit", () => {
    expect(tickRows([".r3"], "foxes-first")).toEqual([".7."]);
  });

  it("row-major is not symmetric: mirror the grid and the fox eats", () => {
    expect(tickRows(["3r."], "row-major")).toEqual([".7."]);
  });

  it("a rabbit eaten before its turn does not act", () => {
    // fox eats it, so no rabbit is left to move or breed
    expect(tickRows(["3r."], "row-major", { ...DEFAULT_TRAITS, rabbit: { ...DEFAULT_TRAITS.rabbit, birthRate: 1 } })).toEqual([".7."]);
  });
});

describe("Ecosystem.tick", () => {
  it("does not change the jar it is given", () => {
    const jar = populateJar(PRESET_SCENARIOS[0]!, DEFAULT_TRAITS, new Mulberry32(1));
    const before = JSON.stringify(jar.toSnapshot());
    new Ecosystem("row-major").tick(jar, new Mulberry32(1));
    expect(JSON.stringify(jar.toSnapshot())).toBe(before);
  });

  for (const order of UPDATE_ORDERS) {
    it(`keeps the jar well-formed for 150 ticks (${order})`, () => {
      let jar = populateJar(PRESET_SCENARIOS[1]!, DEFAULT_TRAITS, new Mulberry32(1));
      const ecosystem = new Ecosystem(order);
      const random = new Mulberry32(3);
      for (let t = 0; t < 150; t++) {
        const before = jar.population();
        jar = ecosystem.tick(jar, random);
        const after = jar.population();
        for (const a of jar.animals()) {
          expect(jar.animalAt(a.position)).toBe(a); // positions in sync
          if ("energy" in a) expect(a.energy).toBeGreaterThan(0);
        }
        // each animal leaves at most one baby, so a population can at most double
        expect(after.rabbit).toBeLessThanOrEqual(2 * before.rabbit);
        expect(after.fox).toBeLessThanOrEqual(2 * before.fox);
      }
    });
  }
});

describe("advance (in place) vs tick (copy)", () => {
  it.each(UPDATE_ORDERS)("%s: same run, and advance keeps the same jar object", (order) => {
    const ecosystem = new Ecosystem(order);
    const start = PRESET_SCENARIOS[0]!;
    const ra = new Mulberry32(5);
    const rb = new Mulberry32(5);
    let copied = populateJar(start, DEFAULT_TRAITS, ra);
    const inPlace = populateJar(start, DEFAULT_TRAITS, rb);
    for (let i = 0; i < 40; i++) {
      const before = copied.toSnapshot();
      const next = ecosystem.tick(copied, ra);
      expect(copied.toSnapshot()).toEqual(before); // tick leaves its input alone
      copied = next;
      ecosystem.advance(inPlace, rb);
      expect(inPlace.toSnapshot()).toEqual(copied.toSnapshot());
    }
  });
});

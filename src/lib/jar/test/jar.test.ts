import { describe, expect, it } from "vitest";
import type { Jar } from "..";
import { jarFrom, rowsOf } from "../../../testing/helpers";

describe("Jar", () => {
  it("neighbours are N, E, S, W and stop at the walls", () => {
    const jar = jarFrom(["...", "...", "..."]);
    const centre = jar.neighbours(jar.at(1, 1)).map((p) => [p.x, p.y]);
    expect(centre).toEqual([
      [1, 0],
      [2, 1],
      [1, 2],
      [0, 1],
    ]);
    expect(jar.neighbours(jar.at(0, 0))).toHaveLength(2);
  });

  it("move keeps the animal's position in sync with its cell", () => {
    const jar = jarFrom(["r."]);
    const rabbit = jar.animals()[0]!;
    jar.move(rabbit, jar.at(1, 0));
    expect(rabbit.position).toBe(jar.at(1, 0));
    expect(jar.animalAt(jar.at(1, 0))).toBe(rabbit);
    expect(rowsOf(jar)).toEqual([".r"]);
  });

  it("refuses to put two animals in one cell", () => {
    const jar = jarFrom(["rr"]);
    const [a, b] = jar.animals();
    expect(() => jar.move(a!, b!.position)).toThrow(/occupied/);
  });

  it("clone is deep: changing the copy leaves the original alone", () => {
    const jar = jarFrom(["r."]);
    const copy = jar.clone();
    copy.move(copy.animals()[0]!, copy.at(1, 0));
    expect(rowsOf(jar)).toEqual(["r."]);
    expect(rowsOf(copy)).toEqual([".r"]);
  });

  it("snapshot round-trips", () => {
    const rows = ["r.5", ".r."];
    expect(rowsOf(jarFrom(rows))).toEqual(rows);
  });

  it("counts the population per species", () => {
    expect(jarFrom(["rr5", "..r"]).population()).toEqual({ rabbit: 3, fox: 1 });
  });

  it("keeps the population counts in step with place, move and remove", () => {
    const jar = jarFrom(["r5.", "..r"]);
    const [rabbit, fox] = jar.animals();
    const check = (j: Jar) => {
      const counted = { rabbit: 0, fox: 0 };
      for (const a of j.animals()) counted[a.species]++;
      expect(j.population()).toEqual(counted);
    };
    check(jar);
    jar.move(rabbit!, jar.at(0, 1));
    check(jar);
    jar.remove(fox!);
    check(jar);
    jar.place(fox!.clone());
    check(jar);

    // A copy keeps its own counts.
    const copy = jar.clone();
    copy.remove(copy.animals()[0]!);
    check(copy);
    check(jar);
    expect(copy.population().rabbit + copy.population().fox).toBe(jar.population().rabbit + jar.population().fox - 1);
  });

  it("neighbours and emptyNeighbours fill and clear a reused array", () => {
    const jar = jarFrom(["...", ".r.", "..5"]);
    const out = [jar.at(0, 0), jar.at(0, 0), jar.at(0, 0), jar.at(0, 0), jar.at(0, 0)];
    expect(jar.neighbours(jar.at(1, 1), out)).toBe(out);
    expect(out.map((p) => [p.x, p.y])).toEqual([
      [1, 0],
      [2, 1],
      [1, 2],
      [0, 1],
    ]);
    // (2, 1): N is empty, E is the wall, S holds a fox, W a rabbit.
    expect(jar.emptyNeighbours(jar.at(2, 1), out)).toBe(out);
    expect(out.map((p) => [p.x, p.y])).toEqual([[2, 0]]);
  });
});

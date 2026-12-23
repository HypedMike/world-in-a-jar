import { describe, expect, it } from "vitest";
import { Animal, AnimalFactory, DEFAULT_TRAITS, Fox, Rabbit, type SpeciesTraits } from "..";
import { Ecosystem } from "../../ecosystem";
import { Jar } from "../../jar";
import { Mulberry32 } from "../../util/Mulberry32";
import { HAND_TRAITS, jarFrom, rowsOf } from "../../../testing/helpers";

describe("Animal hierarchy", () => {
  it("Rabbit and Fox are Animals that carry their birth rate", () => {
    const jar = new Jar(2, 1);
    const factory = new AnimalFactory(DEFAULT_TRAITS, new Mulberry32(0));
    const rabbit = factory.create({ species: "rabbit" }, jar.at(0, 0));
    const fox = factory.create({ species: "fox", energy: 5 }, jar.at(1, 0));
    expect(rabbit).toBeInstanceOf(Rabbit);
    expect(fox).toBeInstanceOf(Fox);
    expect(rabbit).toBeInstanceOf(Animal);
    expect(rabbit.birthRate).toBe(DEFAULT_TRAITS.rabbit.birthRate);
    expect(fox.birthRate).toBe(DEFAULT_TRAITS.fox.birthRate);
  });

  it("clone copies state but not identity", () => {
    const jar = jarFrom(["7."]);
    const fox = jar.animals()[0] as Fox;
    const copy = fox.clone();
    expect(copy).not.toBe(fox);
    expect(copy.energy).toBe(7);
    expect(copy.position).toEqual(fox.position);
  });
});

describe("Rabbit.act", () => {
  it("a boxed-in rabbit stays and does not breed", () => {
    const jar = jarFrom(["rr"], { ...HAND_TRAITS, rabbit: { ...HAND_TRAITS.rabbit, birthRate: 1 } });
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(rowsOf(jar)).toEqual(["rr"]);
  });

  it("with birthRate 1 a moving rabbit always leaves a baby", () => {
    const jar = jarFrom(["r."], { ...HAND_TRAITS, rabbit: { ...HAND_TRAITS.rabbit, birthRate: 1 } });
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(rowsOf(jar)).toEqual(["rr"]);
  });
});

describe("Fox.act", () => {
  it("eats a neighbouring rabbit and gains energy", () => {
    const jar = jarFrom(["3r"], HAND_TRAITS);
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(rowsOf(jar)).toEqual([".7"]);
  });

  it("with 1 energy and no prey, starves", () => {
    const jar = jarFrom(["1."], HAND_TRAITS);
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(rowsOf(jar)).toEqual([".."]);
  });

  it("a well-fed fox that moves splits its energy with a baby", () => {
    // 8 + 4 = 12 >= 10: baby gets floor(12 / 2) = 6, parent keeps 6
    const jar = jarFrom(["8r"], HAND_TRAITS);
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(jar.toSnapshot().cells).toEqual([
      { species: "fox", energy: 6, age: 0 }, // the baby
      { species: "fox", energy: 6, age: 1 }, // the parent, one turn older
    ]);
  });

  it("with birthRate 0 a well-fed fox never breeds", () => {
    const jar = jarFrom(["8r"], { ...HAND_TRAITS, fox: { ...HAND_TRAITS.fox, birthRate: 0 } });
    jar.animals()[0]!.act(jar, new Mulberry32(0));
    expect(rowsOf(jar)).toEqual([".f"]); // one fox with 12 energy
  });
});

describe("Lifespan (averageAge, deathRandomness, deathAge)", () => {
  /** Rabbits that never breed, with the given average age and randomness. */
  const lifespanTraits = (averageAge: number, deathRandomness: number): SpeciesTraits => ({
    ...HAND_TRAITS,
    rabbit: { birthRate: 0, averageAge, deathRandomness },
  });
  const rabbits = (traits: SpeciesTraits, n: number, seed = 1) => {
    const jar = new Jar(n, 1);
    const factory = new AnimalFactory(traits, new Mulberry32(seed));
    return Array.from({ length: n }, (_, x) => factory.create({ species: "rabbit" }, jar.at(x, 0)));
  };

  it("with deathRandomness 0, every animal's death age is exactly averageAge", () => {
    expect(new Set(rabbits(lifespanTraits(40, 0), 50).map((r) => r.deathAge))).toEqual(new Set([40]));
  });

  it("death ages fall between averageAge - x and averageAge + x, and vary", () => {
    const ages = rabbits(lifespanTraits(40, 5), 500).map((r) => r.deathAge);
    expect(Math.min(...ages)).toBe(35);
    expect(Math.max(...ages)).toBe(45);
  });

  it("a death age is never below 1", () => {
    const ages = rabbits(lifespanTraits(2, 10), 200).map((r) => r.deathAge);
    expect(Math.min(...ages)).toBe(1);
  });

  it("the same seed draws the same death ages", () => {
    const a = rabbits(lifespanTraits(40, 5), 30, 7).map((r) => r.deathAge);
    const b = rabbits(lifespanTraits(40, 5), 30, 7).map((r) => r.deathAge);
    expect(a).toEqual(b);
  });

  it("an animal gets deathAge turns, then dies of old age", () => {
    let jar = jarFrom(["r.."], lifespanTraits(3, 0));
    const ecosystem = new Ecosystem("row-major");
    const random = new Mulberry32(0);
    for (let turn = 1; turn <= 3; turn++) {
      jar = ecosystem.tick(jar, random);
      expect(jar.animals().map((a) => a.age)).toEqual([turn]);
    }
    jar = ecosystem.tick(jar, random);
    expect(jar.animals()).toEqual([]);
  });

  it("clone keeps age and death age instead of drawing a new one", () => {
    const [rabbit] = rabbits(lifespanTraits(40, 5), 1);
    rabbit!.age = 12;
    const copy = rabbit!.clone();
    expect(copy.age).toBe(12);
    expect(copy.deathAge).toBe(rabbit!.deathAge);
  });

  it("a baby starts at age 0 and draws its own death age", () => {
    const jar = jarFrom(["r."], { ...HAND_TRAITS, rabbit: { birthRate: 1, averageAge: 40, deathRandomness: 5 } });
    jar.animals()[0]!.act(jar, new Mulberry32(3));
    const [baby, parent] = jar.animals();
    expect(parent!.age).toBe(1);
    expect(baby!.age).toBe(0);
    expect(baby!.deathAge).toBeGreaterThanOrEqual(35);
    expect(baby!.deathAge).toBeLessThanOrEqual(45);
  });

  it("a snapshot keeps each animal's age", () => {
    const jar = jarFrom(["r5"], HAND_TRAITS);
    jar.animals().forEach((a, i) => (a.age = 10 + i));
    const reloaded = Jar.fromSnapshot(jar.toSnapshot(), new AnimalFactory(HAND_TRAITS, new Mulberry32(0)));
    expect(reloaded.animals().map((a) => a.age)).toEqual([10, 11]);
  });
});

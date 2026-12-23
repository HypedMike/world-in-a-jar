import { Animal } from "../animal/Animal";
import type { FoxTraits } from "../animal/interfaces/traits";
import { chance, pickIndex, type Random } from "../util/Random";
import type { CompactJar } from "./CompactJar";
import { CellCode } from "./constants/cellCode";
import type { SpeciesRules } from "./interfaces/speciesRules";

/** Reused every turn (turns never overlap). */
const around = new Int32Array(4);
const prey = new Int32Array(4);
const free = new Int32Array(4);

/**
 * The fox's rules, shared by every fox (see `Fox` for the same rules in the
 * object model). Hunts if it can: if a neighbouring cell holds a rabbit, it
 * moves there and eats it (+energyGain). Otherwise it moves to a random empty
 * neighbour (or stays when boxed in) and loses 1 energy. At 0 energy it dies.
 * If it moved and has at least birthEnergy, it may (birthRate) leave a baby
 * behind; the baby takes floor(energy / 2).
 */
export class FoxRules implements SpeciesRules {
  private readonly traits: FoxTraits;

  constructor(traits: FoxTraits) {
    this.traits = traits;
  }

  behave(jar: CompactJar, cell: number, random: Random): void {
    const { species, energy } = jar;

    // One look at the neighbours (N, E, S, W) sorts them into prey and free cells.
    const n = jar.neighbours(cell, around);
    let preyCount = 0;
    let freeCount = 0;
    for (let i = 0; i < n; i++) {
      const c = around[i]!;
      const s = species[c];
      if (s === CellCode.EMPTY) free[freeCount++] = c;
      else if (s === CellCode.RABBIT) prey[preyCount++] = c; // what a fox eats
    }

    let destination = -1;
    if (preyCount > 0) {
      energy[cell]! += this.traits.energyGain;
      destination = prey[pickIndex(random, preyCount)]!;
    } else {
      energy[cell]! -= 1;
      if (freeCount > 0) destination = free[pickIndex(random, freeCount)]!;
    }

    if (energy[cell]! <= 0) {
      jar.remove(cell); // starved
      return;
    }
    if (destination < 0) return; // boxed in, stays put

    if (species[destination] !== CellCode.EMPTY) jar.remove(destination); // eaten
    jar.move(cell, destination);

    if (energy[destination]! >= this.traits.birthEnergy && chance(random, this.traits.birthRate)) {
      const babyEnergy = Math.floor(energy[destination]! / 2);
      energy[destination]! -= babyEnergy;
      jar.place(cell, CellCode.FOX, 0, Animal.drawDeathAge(this.traits, random), babyEnergy);
    }
  }
}

import { Fox } from "../../animal";
import { CellCode, type CompactJar } from "../../compact";
import type { Jar } from "../../jar";
import { CellKind } from "./constants/jarCells";

/** Brighter fox = closer to breeding. */
const isRested = (fox: Fox) => fox.energy >= fox.birthEnergy / 2;

export function encodeCells(jar: Jar, out = new Uint8Array(jar.width * jar.height)): Uint8Array {
  out.fill(CellKind.EMPTY);
  for (const animal of jar.animals()) {
    const i = animal.position.y * jar.width + animal.position.x;
    out[i] = animal instanceof Fox ? (isRested(animal) ? CellKind.FOX : CellKind.TIRED_FOX) : CellKind.RABBIT;
  }
  return out;
}

/** The same as encodeCells, for a jar of the compact model. */
export function encodeCompactCells(
  jar: CompactJar,
  foxBirthEnergy: number,
  out = new Uint8Array(jar.width * jar.height),
): Uint8Array {
  const { species, energy, size } = jar;
  for (let i = 0; i < size; i++) {
    switch (species[i]) {
      case CellCode.RABBIT:
        out[i] = CellKind.RABBIT;
        break;
      case CellCode.FOX:
        out[i] = energy[i]! >= foxBirthEnergy / 2 ? CellKind.FOX : CellKind.TIRED_FOX;
        break;
      default:
        out[i] = CellKind.EMPTY;
    }
  }
  return out;
}

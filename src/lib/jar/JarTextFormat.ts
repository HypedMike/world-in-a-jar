import type { AnimalState } from "../animal/interfaces/animalFactory";
import type { JarSnapshot } from "./interfaces/jarSnapshot";

/**
 * Writes jars as text, handy for tests and hand-worked examples.
 *   "."      empty
 *   "r"      rabbit
 *   "1"–"9"  fox with that much energy
 *   "f"      fox with `defaultFoxEnergy` (parse) / more than 9 energy (format)
 */
export const JarTextFormat = {
  parse(rows: readonly string[], defaultFoxEnergy = 5): JarSnapshot {
    const height = rows.length;
    const width = rows[0]?.length ?? 0;
    const cells: (AnimalState | null)[] = [];
    for (const row of rows) {
      if (row.length !== width) throw new Error("All rows must have the same length");
      for (const ch of row) {
        if (ch === ".") cells.push(null);
        else if (ch === "r") cells.push({ species: "rabbit" });
        else if (ch === "f") cells.push({ species: "fox", energy: defaultFoxEnergy });
        else if (/[1-9]/.test(ch)) cells.push({ species: "fox", energy: Number(ch) });
        else throw new Error(`Unknown cell character "${ch}"`);
      }
    }
    return { width, height, cells };
  },

  format(snapshot: JarSnapshot): string[] {
    const rows: string[] = [];
    for (let y = 0; y < snapshot.height; y++) {
      let row = "";
      for (let x = 0; x < snapshot.width; x++) {
        const c = snapshot.cells[y * snapshot.width + x];
        if (!c) row += ".";
        else if (c.species === "rabbit") row += "r";
        else row += c.energy !== undefined && c.energy <= 9 ? String(c.energy) : "f";
      }
      rows.push(row);
    }
    return rows;
  },
};

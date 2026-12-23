import { SPECIES, type Species } from "../animal";
import type { PopulationHistory, HistorySummary } from "./interfaces/populationHistory";

export function summarize(history: PopulationHistory): HistorySummary {
  const last = history[history.length - 1];
  if (!last) throw new Error("Empty history");
  const final = {} as Record<Species, number>;
  const peak = {} as Record<Species, number>;
  const extinctAt = {} as Record<Species, number | null>;
  for (const s of SPECIES) {
    final[s] = last[s];
    // A loop, not Math.max(...history): spreading a long history overflows the call stack.
    let max = -Infinity;
    for (const h of history) if (h[s] > max) max = h[s];
    peak[s] = max;
    extinctAt[s] = history.find((h) => h[s] === 0)?.tick ?? null;
  }
  return { final, peak, extinctAt };
}

/** One column per run and species, one row per tick. */
export function historiesToCsv(runs: readonly { label: string; history: PopulationHistory }[]): string {
  const header = ["tick", ...runs.flatMap((r) => SPECIES.map((s) => `${r.label} ${s}`))];
  const length = Math.max(...runs.map((r) => r.history.length));
  const lines = [header.join(",")];
  for (let t = 0; t < length; t++) {
    const row = [String(t)];
    for (const r of runs) {
      const sample = r.history[t];
      for (const s of SPECIES) row.push(sample ? String(sample[s]) : "");
    }
    lines.push(row.join(","));
  }
  return lines.join("\n");
}

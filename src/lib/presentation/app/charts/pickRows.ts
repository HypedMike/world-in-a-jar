import type { Series } from "./interfaces/lineChart";

/**
 * The x positions worth drawing. A long history is cut into stretches, and each
 * series keeps its lowest and highest point of every stretch (and a gap, if
 * there is one), so redraws stay fast and no peak or crash disappears.
 */
export function pickRows(series: readonly Series[], length: number, stretches: number): number[] {
  const size = Math.ceil(length / stretches);
  if (size <= 2) return Array.from({ length }, (_, x) => x);

  const keep = new Set([0, length - 1]);
  for (let start = 0; start < length; start += size) {
    for (const { values } of series) {
      let low = -1;
      let high = -1;
      let gap = -1;
      for (let x = start; x < Math.min(start + size, length); x++) {
        const v = values[x] ?? null;
        if (v === null) gap = x;
        else {
          if (low < 0 || v < values[low]!) low = x;
          if (high < 0 || v > values[high]!) high = x;
        }
      }
      for (const x of [low, high, gap]) if (x >= 0) keep.add(x);
    }
  }
  return [...keep].sort((a, b) => a - b);
}

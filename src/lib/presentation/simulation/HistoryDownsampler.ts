import { SPECIES } from "../../animal";
import type { PopulationSample } from "../../application";
import { MAX_HISTORY_BUCKETS } from "./constants/historyDownsampler";
import type { HistoryBucket } from "./interfaces/historyDownsampler";

/**
 * Keeps a run's population history in bounded memory, as samples arrive.
 *
 * Ticks are grouped into stretches ("buckets") of `width` ticks. A bucket keeps
 * only each species' lowest and highest sample, so no peak or crash is lost.
 * When there are more than `maxBuckets`, neighbours are merged in pairs and
 * `width` doubles. Until then `width` is 1 and every sample is kept as it is.
 * Memory and the work to read the history stay the same however long the run.
 */
export class HistoryDownsampler {
  private readonly maxBuckets: number;
  private width = 1;
  private buckets: HistoryBucket[] = [];
  private first: PopulationSample | null = null;
  private latest: PopulationSample | null = null;

  constructor(maxBuckets: number = MAX_HISTORY_BUCKETS) {
    if (maxBuckets < 2) throw new Error("maxBuckets must be at least 2");
    this.maxBuckets = maxBuckets;
  }

  /** Adds the next sample. Samples must arrive in tick order. */
  add(sample: PopulationSample): void {
    this.first ??= sample;
    this.latest = sample;
    const index = Math.floor(sample.tick / this.width);
    const last = this.buckets[this.buckets.length - 1];
    if (last && last.index === index) {
      for (const s of SPECIES) {
        if (sample[s] < last.low[s][s]) last.low[s] = sample;
        if (sample[s] > last.high[s][s]) last.high[s] = sample;
      }
      return;
    }
    const low = {} as HistoryBucket["low"];
    const high = {} as HistoryBucket["high"];
    for (const s of SPECIES) low[s] = high[s] = sample;
    this.buckets.push({ index, low, high });
    if (this.buckets.length > this.maxBuckets) this.halve();
  }

  /**
   * The kept samples in tick order: the first, every bucket's lows and highs,
   * and the latest, which is always last. Every sample of a short run.
   */
  samples(): PopulationSample[] {
    const kept = new Set<PopulationSample>();
    if (this.first) kept.add(this.first);
    for (const b of this.buckets) {
      for (const s of SPECIES) {
        kept.add(b.low[s]);
        kept.add(b.high[s]);
      }
    }
    if (this.latest) kept.add(this.latest);
    return [...kept].sort((a, b) => a.tick - b.tick);
  }

  /** Merges neighbouring buckets in pairs; the lowest of two lows is the low of both. */
  private halve(): void {
    this.width *= 2;
    const merged: HistoryBucket[] = [];
    for (const b of this.buckets) {
      const index = Math.floor(b.index / 2);
      const into = merged[merged.length - 1];
      if (into && into.index === index) {
        for (const s of SPECIES) {
          if (b.low[s][s] < into.low[s][s]) into.low[s] = b.low[s];
          if (b.high[s][s] > into.high[s][s]) into.high[s] = b.high[s];
        }
      } else {
        merged.push({ index, low: { ...b.low }, high: { ...b.high } });
      }
    }
    this.buckets = merged;
  }
}

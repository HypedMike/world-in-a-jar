import type { MemoryMeasurement, MeasureMemory } from "./interfaces/workerHeapProbe";
import { MB, WORKER_SCOPE } from "./constants/workerHeapProbe";

/**
 * Measures the simulation worker's JavaScript heap. A worker can't read its
 * own heap (`performance.memory` exists only on the page), so the page asks
 * the browser with `performance.measureUserAgentSpecificMemory()`, which
 * covers the page and its workers, and keeps the worker's share.
 *
 * That API only exists in Chromium browsers, and only when the page is
 * cross-origin isolated (the COOP/COEP headers set in vite.config.ts).
 * Chromium may wait for its next garbage collection before answering, so a
 * reading can be a few seconds old.
 */

/** Bytes that belong only to dedicated workers. Memory shared with the page is left out. */
export function workerBytes(m: MemoryMeasurement): number {
  return m.breakdown
    .filter((e) => e.attribution.length > 0 && e.attribution.every((a) => a.scope === WORKER_SCOPE))
    .reduce((sum, e) => sum + e.bytes, 0);
}

/** The browser's measuring function, or null where it isn't available. */
export function browserMeasureMemory(): MeasureMemory | null {
  const perf = performance as Performance & { measureUserAgentSpecificMemory?: () => Promise<MemoryMeasurement> };
  if (!globalThis.crossOriginIsolated || typeof perf.measureUserAgentSpecificMemory !== "function") return null;
  return () => perf.measureUserAgentSpecificMemory!();
}

export class WorkerHeapProbe {
  private readonly measure: MeasureMemory | null;
  /** Pause between one answer and the next request. */
  private readonly gapMs: number;
  private latestMB: number | null = null;

  constructor(measure: MeasureMemory | null = browserMeasureMemory(), gapMs = 1000) {
    this.measure = measure;
    this.gapMs = gapMs;
  }

  /** False when the browser can't measure a worker's memory. */
  get available(): boolean {
    return this.measure !== null;
  }

  /** The last reading in MB, or null before the first one. */
  read = (): number | null => this.latestMB;

  /** Measures again and again, one request at a time. Returns a stop function. */
  start(): () => void {
    const measure = this.measure;
    if (!measure) return () => {};
    let running = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      measure()
        .then((m) => {
          if (running) this.latestMB = workerBytes(m) / MB;
        })
        .then(
          () => {
            if (running) timer = setTimeout(next, this.gapMs);
          },
          (e: unknown) => {
            // Once refused, it will keep being refused: stop asking.
            console.warn("Couldn't measure the worker's memory:", e);
            running = false;
          },
        );
    };
    next();
    return () => {
      running = false;
      clearTimeout(timer);
    };
  }
}

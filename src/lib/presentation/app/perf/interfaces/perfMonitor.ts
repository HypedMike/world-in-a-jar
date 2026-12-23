export type WorkKind = "simulation" | "render";

export interface HeapReading {
  usedMB: number;
  totalMB: number;
  limitMB: number;
}

export interface PerfSample {
  /** Percent of the interval spent on each kind of work. */
  cpu: Record<WorkKind, number>;
  /** Average milliseconds per simulation tick, or null when nothing ticked. */
  msPerTick: number | null;
  ticksPerSecond: number;
  fps: number;
  /** The page's heap. Null when the browser doesn't report heap size. */
  heap: HeapReading | null;
  /** The simulation worker's heap in MB. Null when it can't be measured or hasn't been yet. */
  workerHeapMB: number | null;
}

/** Something that measures the worker's heap in the background (see `WorkerHeapProbe`). */
export interface WorkerHeapSource {
  /** False when this browser can't measure it at all. */
  readonly available: boolean;
  start(): () => void;
  read(): number | null;
}

export interface PerfMonitorOptions {
  now?: () => number;
  readHeap?: () => HeapReading | null;
  workerHeap?: WorkerHeapSource;
  /** How many one-second samples to keep. */
  historyLength?: number;
}

/** Chrome's non-standard `performance.memory`. */
export interface ChromeMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

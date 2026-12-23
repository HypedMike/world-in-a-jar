import type { WorkKind, HeapReading, PerfSample, WorkerHeapSource, PerfMonitorOptions, ChromeMemory } from "./interfaces/perfMonitor";
import { MB } from "./constants/perfMonitor";

/**
 * Measures how much work the page does. Browsers don't expose the machine's
 * CPU usage, so "CPU" here is the share of each second spent on the simulation
 * (timed in its worker and reported back) and on rendering (timed on the
 * page's main thread). Memory is the JavaScript heap of the page and, read
 * separately, of the simulation worker. Only Chromium-based browsers report
 * them.
 */

export function readBrowserHeap(): HeapReading | null {
  const memory = (performance as Performance & { memory?: ChromeMemory }).memory;
  if (!memory) return null;
  return {
    usedMB: memory.usedJSHeapSize / MB,
    totalMB: memory.totalJSHeapSize / MB,
    limitMB: memory.jsHeapSizeLimit / MB,
  };
}

export class PerfMonitor {
  private readonly now: () => number;
  private readonly readHeap: () => HeapReading | null;
  private readonly workerHeap: WorkerHeapSource | null;
  /** Whether the worker's heap can be measured here (readings may still be on their way). */
  readonly measuresWorkerHeap: boolean;
  private readonly historyLength: number;

  private busy: Record<WorkKind, number> = { simulation: 0, render: 0 };
  private ticks = 0;
  private frames = 0;
  private since: number;
  private history: readonly PerfSample[] = [];
  private readonly listeners = new Set<() => void>();

  constructor({
    now = () => performance.now(),
    readHeap = readBrowserHeap,
    workerHeap,
    historyLength = 60,
  }: PerfMonitorOptions = {}) {
    this.now = now;
    this.readHeap = readHeap;
    this.workerHeap = workerHeap ?? null;
    this.measuresWorkerHeap = workerHeap?.available ?? false;
    this.historyLength = historyLength;
    this.since = now();
  }

  /** Runs `work`, adds its duration to `kind`, and returns its result. */
  time<T>(kind: WorkKind, work: () => T, ticks = 0): T {
    const start = this.now();
    try {
      return work();
    } finally {
      this.record(kind, this.now() - start, ticks);
    }
  }

  record(kind: WorkKind, ms: number, ticks = 0): void {
    this.busy[kind] += ms;
    this.ticks += ticks;
  }

  frame(): void {
    this.frames++;
  }

  /** Closes the current interval into a sample and starts the next one. */
  sample(): PerfSample {
    const now = this.now();
    const elapsed = Math.max(1, now - this.since);
    const percent = (ms: number) => Math.min(100, (ms / elapsed) * 100);
    const s: PerfSample = {
      cpu: { simulation: percent(this.busy.simulation), render: percent(this.busy.render) },
      msPerTick: this.ticks > 0 ? this.busy.simulation / this.ticks : null,
      ticksPerSecond: (this.ticks / elapsed) * 1000,
      fps: (this.frames / elapsed) * 1000,
      heap: this.readHeap(),
      workerHeapMB: this.workerHeap?.read() ?? null,
    };
    this.busy = { simulation: 0, render: 0 };
    this.ticks = 0;
    this.frames = 0;
    this.since = now;
    this.history = [...this.history, s].slice(-this.historyLength);
    this.listeners.forEach((l) => l());
    return s;
  }

  /** Starts counting frames and sampling once a second. Returns a stop function. */
  start(intervalMs = 1000): () => void {
    let id = 0;
    const onFrame = () => {
      this.frame();
      id = requestAnimationFrame(onFrame);
    };
    id = requestAnimationFrame(onFrame);
    this.since = this.now();
    const timer = setInterval(() => this.sample(), intervalMs);
    const stopWorkerHeap = this.workerHeap?.start();
    return () => {
      cancelAnimationFrame(id);
      clearInterval(timer);
      stopWorkerHeap?.();
    };
  }

  // For React's useSyncExternalStore.
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getHistory = (): readonly PerfSample[] => this.history;
}

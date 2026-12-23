import { afterEach, describe, expect, it, vi } from "vitest";
import { PerfMonitor } from "../PerfMonitor";
import { WorkerHeapProbe, workerBytes } from "../WorkerHeapProbe";
import type { MemoryMeasurement } from "../interfaces/workerHeapProbe";

const MB = 1024 * 1024;
const page = { url: "http://localhost/", scope: "Window" };
const worker = { url: "http://localhost/simulation.worker.js", scope: "DedicatedWorkerGlobalScope" };

const measurement = (workerMB: number): MemoryMeasurement => ({
  bytes: (30 + workerMB + 2) * MB,
  breakdown: [
    { bytes: 30 * MB, attribution: [page], types: ["JavaScript"] },
    { bytes: workerMB * MB, attribution: [worker], types: ["JavaScript"] },
    { bytes: 2 * MB, attribution: [page, worker], types: ["JavaScript"] }, // shared
    { bytes: 5 * MB, attribution: [], types: [] }, // not attributed
  ],
});

afterEach(() => vi.useRealTimers());

describe("workerBytes", () => {
  it("counts only memory that belongs to workers alone", () => {
    expect(workerBytes(measurement(12)) / MB).toBe(12);
  });
});

describe("WorkerHeapProbe", () => {
  it("measures one at a time, waiting between answers, until stopped", async () => {
    vi.useFakeTimers();
    let calls = 0;
    const probe = new WorkerHeapProbe(async () => measurement(++calls * 10), 1000);
    expect(probe.read()).toBeNull();
    const stop = probe.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(probe.read()).toBe(10);
    await vi.advanceTimersByTimeAsync(999);
    expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(probe.read()).toBe(20);
    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(calls).toBe(2);
  });

  it("stops asking once the browser refuses", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let calls = 0;
    const probe = new WorkerHeapProbe(() => (calls++, Promise.reject(new Error("SecurityError"))), 1000);
    probe.start();
    await vi.advanceTimersByTimeAsync(5000);
    expect(calls).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(probe.read()).toBeNull();
    warn.mockRestore();
  });

  it("is unavailable without a measuring function", () => {
    const probe = new WorkerHeapProbe(null);
    expect(probe.available).toBe(false);
    probe.start()();
    expect(probe.read()).toBeNull();
  });
});

describe("PerfMonitor with a worker heap", () => {
  it("adds the latest worker reading to each sample", () => {
    let reading: number | null = null;
    const monitor = new PerfMonitor({
      now: () => 0,
      readHeap: () => null,
      workerHeap: { available: true, start: () => () => {}, read: () => reading },
    });
    expect(monitor.measuresWorkerHeap).toBe(true);
    expect(monitor.sample().workerHeapMB).toBeNull();
    reading = 42;
    expect(monitor.sample().workerHeapMB).toBe(42);
  });

  it("doesn't measure it when no source is given", () => {
    const monitor = new PerfMonitor({ now: () => 0, readHeap: () => null });
    expect(monitor.measuresWorkerHeap).toBe(false);
    expect(monitor.sample().workerHeapMB).toBeNull();
  });
});

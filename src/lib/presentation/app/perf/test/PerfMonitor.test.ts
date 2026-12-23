import { describe, expect, it } from "vitest";
import { PerfMonitor } from "../PerfMonitor";

/** A monitor on a fake clock that only moves when the test says so. */
function setup(heap = { usedMB: 12, totalMB: 20, limitMB: 4096 }) {
  let t = 0;
  const monitor = new PerfMonitor({ now: () => t, readHeap: () => heap, historyLength: 3 });
  return { monitor, advance: (ms: number) => (t += ms) };
}

describe("PerfMonitor", () => {
  it("turns busy time into a share of the interval, per kind of work", () => {
    const { monitor, advance } = setup();
    monitor.record("simulation", 100, 50);
    monitor.record("render", 50);
    advance(1000);
    const s = monitor.sample();
    expect(s.cpu.simulation).toBeCloseTo(10);
    expect(s.cpu.render).toBeCloseTo(5);
    expect(s.msPerTick).toBeCloseTo(2);
    expect(s.ticksPerSecond).toBeCloseTo(50);
    expect(s.heap?.usedMB).toBe(12);
  });

  it("times work with the clock and returns its result", () => {
    const { monitor, advance } = setup();
    const result = monitor.time("simulation", () => (advance(30), "done"), 3);
    advance(970);
    expect(result).toBe("done");
    expect(monitor.sample().msPerTick).toBeCloseTo(10);
  });

  it("starts each interval from zero and keeps only the last samples", () => {
    const { monitor, advance } = setup();
    monitor.record("render", 500);
    for (let i = 0; i < 5; i++) {
      advance(1000);
      monitor.sample();
    }
    const history = monitor.getHistory();
    expect(history).toHaveLength(3);
    expect(history.every((s) => s.cpu.render === 0 && s.msPerTick === null)).toBe(true);
  });

  it("notifies subscribers on each sample", () => {
    const { monitor, advance } = setup();
    let calls = 0;
    const unsubscribe = monitor.subscribe(() => calls++);
    advance(1000);
    monitor.sample();
    unsubscribe();
    monitor.sample();
    expect(calls).toBe(1);
  });
});

import { useSyncExternalStore } from "react";
import type { PerfSample } from "./interfaces/perfMonitor";
import type { PerfViewProps } from "./interfaces/perfView";
import { LineChart } from "../charts/LineChart";
import { COLORS } from "./constants/perfView";

/** CPU time and memory (page and worker JS heaps) over the last minute. The monitor runs elsewhere; this only shows it. */
export function PerfView({ monitor, thread }: PerfViewProps) {
  const inWorker = thread === "worker";
  const history = useSyncExternalStore(
    monitor.subscribe,
    monitor.getHistory,
    monitor.getHistory,
  );
  const last: PerfSample | undefined = history[history.length - 1];
  const heapAvailable = history.some((s) => s.heap);
  const workerHeapAvailable = history.some((s) => s.workerHeapMB !== null);

  return (
    <div className="perf" id="performance">
      <p className="hint">
        <strong>CPU</strong> is the share of each second spent running the
        simulation{" "}
        {inWorker
          ? "(in a background worker, so it doesn't block the page)"
          : "(on the page thread, so it blocks the page)"}{" "}
        and drawing it (on the page). Browsers don't show the computer's CPU
        usage. <strong>Memory</strong> is the JavaScript heap of the page and of
        the simulation worker, which only Chromium browsers report. The browser
        answers for the worker after its next garbage collection, so its line
        can start late (up to about 20 s on an idle page) and lag a few seconds
        behind.
      </p>

      <dl className="stats">
        <div>
          <dt>CPU (sim + render)</dt>
          <dd>
            {last ? `${fmt(last.cpu.simulation + last.cpu.render, 1)} %` : "—"}
          </dd>
        </div>
        <div>
          <dt>Time per tick</dt>
          <dd>
            {last?.msPerTick != null ? `${fmt(last.msPerTick, 2)} ms` : "—"}
          </dd>
        </div>
        <div>
          <dt>Ticks / frames per s</dt>
          <dd>
            {last
              ? `${fmt(last.ticksPerSecond, 0)} / ${fmt(last.fps, 0)}`
              : "—"}
          </dd>
        </div>
        <div>
          <dt>Page heap</dt>
          <dd>{last?.heap ? `${fmt(last.heap.usedMB, 1)} MB` : "n/a"}</dd>
        </div>
        <div>
          <dt>Worker heap</dt>
          <dd>
            {!inWorker
              ? "no worker"
              : last?.workerHeapMB != null
                ? `${fmt(last.workerHeapMB, 1)} MB`
                : monitor.measuresWorkerHeap
                  ? "measuring…"
                  : "n/a"}
          </dd>
        </div>
      </dl>

      <div className="perf-charts">
        <div className="chart-wrap">
          <h3>CPU: time spent (%)</h3>
          <LineChart
            height={140}
            xLabel="seconds (last 60)"
            series={[
              {
                label: inWorker
                  ? "Simulation (worker)"
                  : "Simulation (page thread)",
                color: COLORS.simulation,
                values: history.map((s) => s.cpu.simulation),
              },
              {
                label: "Render (page: React + canvas)",
                color: COLORS.render,
                values: history.map((s) => s.cpu.render),
              },
            ]}
          />
        </div>
        <div className="chart-wrap">
          <h3>Memory: JS heap used (MB)</h3>
          {heapAvailable || workerHeapAvailable ? (
            <LineChart
              height={140}
              xLabel="seconds (last 60)"
              series={[
                ...(heapAvailable
                  ? [
                      {
                        label: "Page",
                        color: COLORS.heap,
                        values: history.map((s) => s.heap?.usedMB ?? 0),
                      },
                    ]
                  : []),
                ...(workerHeapAvailable
                  ? [
                      {
                        label: "Worker (simulation)",
                        color: COLORS.workerHeap,
                        values: history.map((s) => s.workerHeapMB),
                      },
                    ]
                  : []),
              ]}
            />
          ) : (
            <p className="hint">This browser doesn't report heap size.</p>
          )}
          {last?.heap && (
            <small className="hint">
              Page: allocated {fmt(last.heap.totalMB, 1)} MB of a{" "}
              {fmt(last.heap.limitMB, 0)} MB limit.
            </small>
          )}
          {!monitor.measuresWorkerHeap && (
            <small className="hint">
              The worker's heap needs a cross-origin isolated page (see
              vite.config.ts) and a Chromium browser.
            </small>
          )}
        </div>
      </div>
    </div>
  );
}

const fmt = (n: number, digits: number) => n.toFixed(digits);

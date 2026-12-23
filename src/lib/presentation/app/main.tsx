/**
 * Composition root: wires the seeded RNG, presets and worker into
 * the React app and mounts it.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PRESET_SCENARIOS } from "./constants/presetScenarios";
import { App } from "./App";
import { PerfMonitor } from "./perf/PerfMonitor";
import { WorkerHeapProbe } from "./perf/WorkerHeapProbe";
import { InProcessSimulationClient } from "../simulation/SimulationClient";
import { WorkerSimulationClient } from "../simulation/worker/WorkerSimulationClient";
import { mulberry32 } from "../../util/Mulberry32";
import "./style.css";

// By default the jar runs in a worker, so long ticks never block the page. It
// can also run on the page's thread, to compare the two.
const workerClient = () =>
  new WorkerSimulationClient(
    () => new Worker(new URL("../simulation/worker/simulation.worker.ts", import.meta.url), { type: "module" }),
  );
const simulations = {
  worker: workerClient(),
  page: new InProcessSimulationClient(mulberry32),
};
// Each compared run has its own worker, started only while it runs.
const comparison = [workerClient(), workerClient()] as const;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App
      presets={PRESET_SCENARIOS}
      simulations={simulations}
      comparison={comparison}
      monitor={new PerfMonitor({ workerHeap: new WorkerHeapProbe() })}
    />
  </StrictMode>,
);

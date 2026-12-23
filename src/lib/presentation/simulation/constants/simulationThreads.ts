/** Where the simulation can run. */
export const SIMULATION_THREADS = ["worker", "page"] as const;

export const SIMULATION_THREAD_LABELS = {
  worker: "Background worker",
  page: "Page thread (no worker)",
};

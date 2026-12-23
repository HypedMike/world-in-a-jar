/** How the simulation stores the animals (see docs/domains.md, compact). */
export const SIMULATION_MODELS = ["objects", "compact"] as const;

export const SIMULATION_MODEL_LABELS = {
  objects: "One object per animal",
  compact: "Compact (typed arrays, no objects)",
};

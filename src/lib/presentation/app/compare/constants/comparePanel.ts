/**
 * Length of each compared run. The two histories share one x axis, so every tick
 * must be kept: this has to stay below `MAX_HISTORY_BUCKETS`, above which
 * `HistoryDownsampler` starts to skip ticks (different ones in each run).
 */
export const COMPARISON_TICKS = 250;

/** The rabbit birth chances compared at first. */
export const DEFAULT_BIRTH_RATES = [0.1, 0.3] as const;

export const RUN_NAMES = ["A", "B"] as const;

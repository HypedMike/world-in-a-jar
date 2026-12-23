import type { Population } from "../../../../jar";

export interface PlaybackControlsProps {
  /** Ticks per second. */
  speed: number;
  onSpeedChange: (speed: number) => void;
  playing: boolean;
  onPlayToggle: () => void;
  onStep: () => void;
  onReplay: () => void;
  tick: number;
  /** Counts at this tick; absent until the first frame arrives. */
  population: Population | undefined;
}

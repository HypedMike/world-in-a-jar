import type { PlaybackControlsProps } from "./interfaces/playbackControls";

/** Speed, play/step/replay and the current counts. Holds no state: every action goes to the parent. */
export function PlaybackControls({
  speed,
  onSpeedChange,
  playing,
  onPlayToggle,
  onStep,
  onReplay,
  tick,
  population,
}: PlaybackControlsProps) {
  return (
    <div className="controls playback">
      <label>
        <span>
          Speed: <output>{speed}</output> ticks/s
        </span>
        <input
          type="range"
          min="1"
          max="60"
          step="1"
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
        />
      </label>

      <div className="row">
        <button type="button" onClick={onPlayToggle}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="secondary" onClick={onStep}>
          Step
        </button>
        <button type="button" className="secondary" onClick={onReplay}>
          Replay
        </button>
      </div>

      <dl className="stats">
        <div>
          <dt>Tick</dt>
          <dd>{tick}</dd>
        </div>
        <div>
          <dt className="rabbit">Rabbits</dt>
          <dd>{population?.rabbit ?? "—"}</dd>
        </div>
        <div>
          <dt className="fox">Foxes</dt>
          <dd>{population?.fox ?? "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

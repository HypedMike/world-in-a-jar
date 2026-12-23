import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { totalAnimals } from "../../../jar";
import type { SimulationFrame } from "../../simulation/interfaces/simulationClient";
import { JarCanvas } from "./JarCanvas";
import { JarSettings } from "./JarSettings";
import { LineChart, speciesSeries } from "../charts/LineChart";
import { PerfView } from "../perf/PerfView";
import { PlaybackControls } from "./PlaybackControls";
import { Tabs } from "../Tabs";
import type { JarPanelProps } from "./interfaces/jarPanel";
import { MAX_BATCH } from "./constants/jarPanel";

/** Task 1: the animated jar, its rules, and its starting state. */
export function JarPanel({
  scenarios,
  settings,
  onSettingsChange,
  simulation,
  thread,
  onThreadChange,
  model,
  onModelChange,
  monitor,
}: JarPanelProps) {
  const scenario = scenarios.selected;

  // Each answer from the simulation arrives here as a frame.
  const [frame, setFrame] = useState<SimulationFrame | null>(null);
  useEffect(
    () =>
      simulation.onFrame((f) => {
        if (f.ticks > 0) monitor.record("simulation", f.simMs, f.ticks);
        // flushSync renders now, so the timing covers React and the canvas draw.
        monitor.time("render", () => flushSync(() => setFrame(f)));
      }),
    [simulation, monitor],
  );

  const [playing, setPlaying] = useState(false);

  // A failed request or worker stops playback and says why. The next frame clears it.
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const offFrame = simulation.onFrame(() => setError(null));
    const offError = simulation.onError((e) => {
      setPlaying(false);
      setError(e.source === "worker" ? `The simulation stopped: ${e.message}` : `Couldn't ${e.source}: ${e.message}`);
    });
    return () => {
      offFrame();
      offError();
    };
  }, [simulation]);

  // Switching thread frees the simulation left behind.
  useEffect(() => () => simulation.dispose(), [simulation]);

  const replay = useCallback(
    () => simulation.load(scenario, settings, model),
    [simulation, scenario, settings, model],
  );

  // A new start, new rules or another model replay the same start from tick 0.
  useEffect(replay, [replay]);

  const [speed, setSpeed] = useState(12);
  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Asks for ticks at the chosen speed. While the worker is still busy with the
  // last batch, nothing is sent, so a slow jar plays slower instead of queueing up.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let carry = 0;
    let id = 0;
    const loop = (now: number) => {
      carry = Math.min(
        carry + ((now - last) / 1000) * speedRef.current,
        MAX_BATCH,
      );
      last = now;
      const n = Math.floor(carry);
      if (n > 0 && !simulation.busy) {
        simulation.advance(n);
        carry -= n;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [playing, simulation]);

  const last = frame?.history[frame.history.length - 1];

  // An empty jar stays empty: stop playing.
  useEffect(() => {
    if (playing && last && totalAnimals(last) === 0) setPlaying(false);
  }, [playing, last]);

  const step = () => {
    setPlaying(false);
    simulation.advance(1);
  };

  const tabs = [
    {
      id: "settings",
      label: "Settings",
      content: (
        <JarSettings
          scenarios={scenarios}
          settings={settings}
          onSettingsChange={onSettingsChange}
          thread={thread}
          onThreadChange={(next) => {
            setPlaying(false);
            onThreadChange(next);
          }}
          model={model}
          onModelChange={(next) => {
            setPlaying(false);
            onModelChange(next);
          }}
          onStartChange={(index) => {
            setPlaying(false);
            scenarios.select(index);
          }}
        />
      ),
    },
    {
      id: "monitor",
      label: "Monitor",
      content: <PerfView monitor={monitor} thread={thread} />,
    },
  ];

  return (
    <section className="panel" id="live">
      <h2>The jar</h2>
      <div className="live-layout">
        <JarCanvas view={frame} visualization={scenario.visualizationType} />

        <div className="side">
          <Tabs label="Jar controls" tabs={tabs} />

          {/* Playback stays visible whichever tab is open. */}
          <PlaybackControls
            speed={speed}
            onSpeedChange={setSpeed}
            playing={playing}
            onPlayToggle={() => setPlaying(!playing)}
            onStep={step}
            onReplay={() => {
              setPlaying(false);
              replay();
            }}
            tick={frame?.tick ?? 0}
            population={last}
          />
          {error && (
            <p className="sim-error" role="alert">
              {error} Press Replay to start again.
            </p>
          )}
        </div>
      </div>
      <div className="chart-wrap">
        <LineChart
          series={speciesSeries(frame?.history ?? [])}
          x={frame?.history.map((h) => h.tick)}
          height={180}
          xLabel="tick"
        />
      </div>
    </section>
  );
}

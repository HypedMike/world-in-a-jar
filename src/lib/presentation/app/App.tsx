import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, type SimulationSettings } from "../../application";
import { JarPanel } from "./jar/JarPanel";
import { ThemePicker } from "./ThemePicker";
import { useScenarios } from "./jar/useScenarios";
import type { AppProps } from "./interfaces/app";
import type { SimulationThread } from "../simulation/interfaces/simulationThread";
import type { SimulationModel } from "../simulation/interfaces/simulationModel";

/** The page. */
export function App({ presets, simulations, monitor }: AppProps) {
  const scenarios = useScenarios(presets);
  const [settings, setSettings] = useState<SimulationSettings>(DEFAULT_SETTINGS);
  const [thread, setThread] = useState<SimulationThread>("worker");
  const [model, setModel] = useState<SimulationModel>("objects");
  // Sample all the time, so the Monitor tab has a history when it is opened.
  useEffect(() => monitor.start(), [monitor]);

  return (
    <>
      <header>
        <div>
          <h1>A little ecosystem in a jar</h1>
          <p className="subtitle">Rabbits and foxes on a grid. A toy, not a model of real biology.</p>
        </div>
        <ThemePicker />
      </header>
      <main>
        {/* Task 1: animated jar, one parameter, replay a start */}
        <JarPanel
          scenarios={scenarios}
          settings={settings}
          onSettingsChange={setSettings}
          simulation={simulations[thread]}
          thread={thread}
          onThreadChange={setThread}
          model={model}
          onModelChange={setModel}
          monitor={monitor}
        />
      </main>
    </>
  );
}

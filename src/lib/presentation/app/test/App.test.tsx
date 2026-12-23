import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PRESET_SCENARIOS } from "../constants/presetScenarios";
import { mulberry32 } from "../../../util/Mulberry32";
import { App } from "../App";
import { Tabs } from "../Tabs";
import { PerfMonitor } from "../perf/PerfMonitor";
import { InProcessSimulationClient } from "../../simulation/SimulationClient";

const render = () =>
  renderToString(
    <App
      presets={PRESET_SCENARIOS}
      simulations={{
        worker: new InProcessSimulationClient(mulberry32),
        page: new InProcessSimulationClient(mulberry32),
      }}
      comparison={[new InProcessSimulationClient(mulberry32), new InProcessSimulationClient(mulberry32)]}
      monitor={new PerfMonitor({ readHeap: () => null })}
    />,
  );

describe("App", () => {
  it("renders the jar panel with the first preset selected at tick 0", () => {
    const html = render();
    expect(html).toContain("The jar");
    expect(html).toContain("Compare two runs");
    expect(html).toContain(PRESET_SCENARIOS[0]!.name);
    expect(html).toMatch(/<dt>Tick<\/dt><dd>0<\/dd>/);
    // Settings and Monitor share one tab list; Settings is open, Monitor isn't rendered.
    expect(html).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Settings</);
    expect(html).toMatch(/role="tab"[^>]*aria-selected="false"[^>]*>Monitor</);
    expect(html).toContain("Update order");
    expect(html).toContain("Run the simulation on");
    expect(html).toContain("One object per animal");
    expect(html).not.toContain("JS heap");
    // Playback is outside the tabs.
    expect(html).toContain(">Play</button>");
  });
});

describe("Tabs", () => {
  const tabs = [
    { id: "settings", label: "Settings", content: <p>settings body</p> },
    { id: "monitor", label: "Monitor", content: <p>monitor body</p> },
  ];

  it("renders only the selected panel", () => {
    const html = renderToString(<Tabs label="t" tabs={tabs} defaultTab="monitor" />);
    expect(html).toContain("monitor body");
    expect(html).not.toContain("settings body");
    expect(html).toMatch(/role="tabpanel"/);
  });
});

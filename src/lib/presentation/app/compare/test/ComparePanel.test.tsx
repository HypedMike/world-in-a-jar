// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SETTINGS,
  Simulation,
  summarize,
  withAverageAge,
  withRabbitBirthRate,
  type SimulationSettings,
} from "../../../../application";
import type { Scenario } from "../../../../jar";
import { mulberry32 } from "../../../../util/Mulberry32";
import { InProcessSimulationClient } from "../../../simulation/SimulationClient";
import { MAX_HISTORY_BUCKETS } from "../../../simulation/constants/historyDownsampler";
import { PRESET_SCENARIOS } from "../../constants/presetScenarios";
import { ComparePanel } from "../ComparePanel";
import { COMPARISON_TICKS } from "../constants/comparePanel";
import { preset } from "../../../../../testing/helpers";

const town = preset("Town jar");
const handWorked = PRESET_SCENARIOS[PRESET_SCENARIOS.length - 1]!;

let element: HTMLElement;
let root: Root;
let clients: readonly [InProcessSimulationClient, InProcessSimulationClient];

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  element = document.createElement("div");
  root = createRoot(element);
  clients = [new InProcessSimulationClient(mulberry32), new InProcessSimulationClient(mulberry32)];
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});

const show = (scenario: Scenario = town, settings: SimulationSettings = DEFAULT_SETTINGS) =>
  act(async () => root.render(<ComparePanel scenario={scenario} settings={settings} clients={clients} />));

const button = () => element.querySelector("button")!;
const run = () => act(async () => button().click());

const slide = (index: number, value: string) =>
  act(async () => {
    const slider = element.querySelectorAll<HTMLInputElement>("input[type=range]")[index]!;
    slider.value = value;
    slider.dispatchEvent(new Event("change", { bubbles: true }));
  });

const table = () =>
  [...element.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent));

/** The table rows for one run, from the object model run directly. */
function expectedRows(name: string, scenario: Scenario, settings: SimulationSettings, birthRate: number) {
  const { history } = new Simulation(scenario, withRabbitBirthRate(settings, birthRate), mulberry32).runFor(
    COMPARISON_TICKS,
  );
  const { peak, final, extinctAt } = summarize(history);
  return (["rabbit", "fox"] as const).map((s) => [
    `${name} (birth chance ${birthRate.toFixed(2)})`,
    s === "rabbit" ? "Rabbits" : "Foxes",
    ...[history[0]![s], peak[s], final[s]].map(String),
    extinctAt[s] === null ? "No" : `Tick ${extinctAt[s]}`,
  ]);
}

describe("ComparePanel", () => {
  it("shows no result until it is run", async () => {
    await show();
    expect(button().textContent).toBe("Run comparison");
    expect(table()).toEqual([]);
    expect(element.querySelector(".chart")).toBeNull();
  });

  it("plots both runs of the same start, and matches running each one directly", async () => {
    await show();
    await run();
    const rows = table();
    expect(rows).toEqual([
      ...expectedRows("A", town, DEFAULT_SETTINGS, 0.1),
      ...expectedRows("B", town, DEFAULT_SETTINGS, 0.3),
    ]);
    // Same start, different outcome.
    expect(rows[0]![2]).toBe(rows[2]![2]);
    expect(rows[1]![2]).toBe(rows[3]![2]);
    expect(rows[0]![4]).not.toBe(rows[2]![4]);

    const curves = [...element.querySelectorAll("path.recharts-line-curve")];
    expect(curves.map((c) => c.getAttribute("stroke-dasharray"))).toEqual([null, null, "6 4", "6 4"]);
    expect(button().disabled).toBe(false);
  });

  it("uses the birth chances that were chosen, including the limits 0 and 1", async () => {
    await show();
    await slide(0, "0");
    await slide(1, "1");
    await run();
    expect(table()).toEqual([
      ...expectedRows("A", town, DEFAULT_SETTINGS, 0),
      ...expectedRows("B", town, DEFAULT_SETTINGS, 1),
    ]);
  });

  it("gives the same result for the same birth chance", async () => {
    await show();
    await slide(0, "0.3");
    await run();
    const rows = table().map((row) => row.slice(1));
    expect(rows.slice(0, 2)).toEqual(rows.slice(2));
  });

  it("shares the other rules, and drops a result they no longer describe", async () => {
    await show();
    await run();
    const settings = withAverageAge(DEFAULT_SETTINGS, "rabbit", 10);
    await show(town, settings);
    expect(table()).toEqual([]);
    await run();
    expect(table()).toEqual([...expectedRows("A", town, settings, 0.1), ...expectedRows("B", town, settings, 0.3)]);

    await slide(0, "0.2");
    expect(table()).toEqual([]);
  });

  it("drops the result when the start changes, and runs a tiny jar", async () => {
    await show();
    await run();
    await show(handWorked);
    expect(table()).toEqual([]);
    await run();
    expect(table()).toEqual([
      ...expectedRows("A", handWorked, DEFAULT_SETTINGS, 0.1),
      ...expectedRows("B", handWorked, DEFAULT_SETTINGS, 0.3),
    ]);
  });

  it("keeps the result when only the live jar's birth chance changes", async () => {
    await show();
    await run();
    const before = table();
    await show(town, withRabbitBirthRate(DEFAULT_SETTINGS, 0.9));
    expect(before).toHaveLength(4);
    expect(table()).toEqual(before);
  });

  it("cancels a run when the rules change before it finishes", async () => {
    await show();
    await act(async () => {
      button().click();
      root.render(<ComparePanel scenario={handWorked} settings={DEFAULT_SETTINGS} clients={clients} />);
    });
    expect(table()).toEqual([]);
    expect(button().disabled).toBe(false);
    expect(clients.map((c) => c.busy)).toEqual([false, false]);
  });

  it("says why it failed, and can run again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await show({ ...town, snapshot: { width: 2, height: 2, cells: [] } });
    await run();
    expect(element.querySelector("[role=alert]")!.textContent).toContain("Snapshot size mismatch");
    expect(button().disabled).toBe(false);

    await show();
    expect(element.querySelector("[role=alert]")).toBeNull();
    await run();
    expect(table()).toHaveLength(4);
  });

  it("is short enough for every tick to be kept, so the runs share an x axis", () => {
    expect(COMPARISON_TICKS + 1).toBeLessThanOrEqual(MAX_HISTORY_BUCKETS);
  });
});

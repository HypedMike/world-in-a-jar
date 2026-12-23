// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { LineChart } from "../LineChart";
import { pickRows } from "../pickRows";
import type { Series } from "../interfaces/lineChart";

/** Renders in a DOM: Recharts draws nothing with renderToString. jsdom has no ResizeObserver, so the chart keeps its initial size. */
async function render(series: readonly Series[]): Promise<Element[]> {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const element = document.createElement("div");
  const root = createRoot(element);
  await act(async () => root.render(<LineChart series={series} />));
  const curves = [...element.querySelectorAll("path.recharts-line-curve")];
  await act(async () => root.unmount());
  return curves;
}

/** How many separate strokes a path has: each starts with a "move to". */
const strokes = (path: Element) => path.getAttribute("d")!.match(/M/g)!.length;

describe("LineChart", () => {
  it("draws one line per series, dashed when asked", async () => {
    const curves = await render([
      { label: "a", color: "#000", values: [0, 5, 10] },
      { label: "b", color: "#f00", dashed: true, values: [10, 5, 0] },
    ]);
    expect(curves.map((c) => c.getAttribute("stroke"))).toEqual(["#000", "#f00"]);
    expect(curves.map((c) => c.getAttribute("stroke-dasharray"))).toEqual([null, "6 4"]);
  });

  it("breaks a line where there is no reading", async () => {
    const curves = await render([{ label: "a", color: "#000", values: [null, 1, 2, null, 3, 4] }]);
    expect(strokes(curves[0]!)).toBe(2);
  });
});

describe("pickRows", () => {
  it("thins a long history but keeps the ends, peaks, crashes and gaps", () => {
    const values: (number | null)[] = Array.from({ length: 10_000 }, () => 50);
    values[1234] = 900;
    values[5678] = 0;
    values[8000] = null;
    const rows = pickRows([{ label: "a", color: "#000", values }], values.length, 100);
    expect(rows.length).toBeLessThan(400);
    expect(rows).toEqual(expect.arrayContaining([0, 1234, 5678, 8000, 9999]));
  });

  it("keeps every point of a short history", () => {
    expect(pickRows([{ label: "a", color: "#000", values: [1, 2, 3] }], 3, 100)).toEqual([0, 1, 2]);
  });
});

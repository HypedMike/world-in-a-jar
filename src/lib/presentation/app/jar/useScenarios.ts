import { useState } from "react";
import type { Scenario } from "../../../jar";
import type { Scenarios } from "./interfaces/useScenarios";

/** The built-in starting states, and which one is selected. */
export function useScenarios(presets: readonly Scenario[]): Scenarios {
  const [selectedIndex, select] = useState(0);
  return { presets, selectedIndex, selected: presets[selectedIndex] ?? presets[0]!, select };
}

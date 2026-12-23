import type { Scenario } from "../../../../jar";

export interface Scenarios {
  presets: readonly Scenario[];
  selectedIndex: number;
  selected: Scenario;
  select: (index: number) => void;
}

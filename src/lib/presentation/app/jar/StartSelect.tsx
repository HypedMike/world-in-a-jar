import type { Scenarios } from "./interfaces/useScenarios";

/** Picks one of the built-in starting states. */
export function StartSelect({ scenarios, onChange }: { scenarios: Scenarios; onChange: (index: number) => void }) {
  return (
    <select value={scenarios.selectedIndex} onChange={(e) => onChange(Number(e.target.value))}>
      {scenarios.presets.map((s, i) => (
        <option key={i} value={i}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

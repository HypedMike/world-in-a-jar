import { SPECIES } from "../../../animal";
import { summarize } from "../../../application";
import { SPECIES_COLORS } from "../jar/constants/jarRenderer";
import { COMPARISON_TICKS, RUN_NAMES } from "./constants/comparePanel";
import type { ComparisonTableProps } from "./interfaces/comparePanel";

/** The two runs in numbers: one row per run and species. */
export function ComparisonTable({ birthRates, histories }: ComparisonTableProps) {
  return (
    <table className="compare-table">
      <thead>
        <tr>
          <th scope="col">Run</th>
          <th scope="col">Species</th>
          <th scope="col">Start</th>
          <th scope="col">Peak</th>
          <th scope="col">Tick {COMPARISON_TICKS}</th>
          <th scope="col">Died out</th>
        </tr>
      </thead>
      <tbody>
        {histories.flatMap((history, i) => {
          const { peak, final, extinctAt } = summarize(history);
          return SPECIES.map((s) => (
            <tr key={`${i}-${s}`}>
              <td>
                {`${RUN_NAMES[i]} (birth chance ${birthRates[i]!.toFixed(2)})`}
              </td>
              <td>{SPECIES_COLORS[s].label}</td>
              <td>{history[0]![s]}</td>
              <td>{peak[s]}</td>
              <td>{final[s]}</td>
              <td>{extinctAt[s] === null ? "No" : `Tick ${extinctAt[s]}`}</td>
            </tr>
          ));
        })}
      </tbody>
    </table>
  );
}

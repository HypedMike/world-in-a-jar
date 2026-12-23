import { useState } from "react";
import { LineChart, speciesSeries } from "../charts/LineChart";
import { RangeField } from "../controls/RangeField";
import { ComparisonTable } from "./ComparisonTable";
import { COMPARISON_TICKS, DEFAULT_BIRTH_RATES, RUN_NAMES } from "./constants/comparePanel";
import type { ComparePanelProps, Pair } from "./interfaces/comparePanel";
import { useComparison } from "./useComparison";

/** Task 2: the same start replayed with two rabbit birth chances, on one chart. */
export function ComparePanel({ scenario, settings, clients }: ComparePanelProps) {
  const [birthRates, setBirthRates] = useState<Pair<number>>(DEFAULT_BIRTH_RATES);
  const { histories, running, error, run } = useComparison(clients, scenario, settings, birthRates);

  return (
    <section className="panel" id="compare">
      <h2>Compare two runs</h2>
      <p className="hint">
        Replays “{scenario.name}” for {COMPARISON_TICKS} ticks with two rabbit birth chances. The start, the seed and
        the other rules in Settings are the same in both runs.
      </p>
      <div className="row">
        {RUN_NAMES.map((name, i) => (
          <RangeField
            key={name}
            label={`Run ${name}: rabbit birth chance`}
            value={birthRates[i]!}
            min={0}
            max={1}
            step={0.01}
            digits={2}
            onCommit={(v) => setBirthRates(([a, b]) => (i === 0 ? [v, b] : [a, v]))}
          />
        ))}
      </div>
      <div className="compare-run">
        <button type="button" onClick={run} disabled={running}>
          {running ? "Running…" : "Run comparison"}
        </button>
      </div>
      {error && (
        <p className="sim-error" role="alert">
          The comparison stopped: {error}
        </p>
      )}
      {histories && (
        <>
          <div className="chart-wrap">
            <LineChart
              series={histories.flatMap((history, i) =>
                speciesSeries(history, `${RUN_NAMES[i]} (${birthRates[i]!.toFixed(2)}): `, i === 1),
              )}
              height={260}
              xLabel="tick"
            />
          </div>
          <ComparisonTable birthRates={birthRates} histories={histories} />
        </>
      )}
    </section>
  );
}

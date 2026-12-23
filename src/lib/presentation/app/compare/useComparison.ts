import { useCallback, useEffect, useMemo, useState } from "react";
import { withRabbitBirthRate, type PopulationHistory, type SimulationSettings } from "../../../application";
import type { Scenario } from "../../../jar";
import type { SimulationClient } from "../../simulation/SimulationClient";
import { COMPARISON_TICKS } from "./constants/comparePanel";
import type { Comparison, Pair } from "./interfaces/comparePanel";

/**
 * Replays one start twice, with a different rabbit birth chance each time.
 * Changing the start or a rule cancels the runs and drops the old result, so
 * the chart never shows rules other than the ones on the page.
 */
export function useComparison(
  clients: Pair<SimulationClient>,
  scenario: Scenario,
  settings: SimulationSettings,
  birthRates: Pair<number>,
): Comparison {
  const [finished, setFinished] = useState<readonly (PopulationHistory | null)[]>([null, null]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compared by content: the live jar's own birth chance is replaced here, so
  // changing it must not throw away a comparison it has no effect on.
  const key = JSON.stringify(birthRates.map((rate) => withRabbitBirthRate(settings, rate)));
  const rules = useMemo(() => JSON.parse(key) as Pair<SimulationSettings>, [key]);

  useEffect(() => {
    const offs = clients.flatMap((client, i) => [
      client.onFrame((frame) => {
        if (frame.tick < COMPARISON_TICKS) return; // the start, before the run
        client.dispose(); // done: free the jar
        setFinished((all) => all.map((history, j) => (j === i ? frame.history : history)));
      }),
      client.onError((e) => {
        clients.forEach((c) => c.dispose());
        setRunning(false);
        setError(e.message);
      }),
    ]);
    return () => offs.forEach((off) => off());
  }, [clients]);

  useEffect(
    () => () => {
      clients.forEach((c) => c.dispose());
      setFinished([null, null]);
      setRunning(false);
      setError(null);
    },
    [clients, scenario, rules],
  );

  const [a, b] = finished;
  const histories = useMemo(() => (a && b ? ([a, b] as const) : null), [a, b]);
  useEffect(() => {
    if (histories) setRunning(false);
  }, [histories]);

  const run = useCallback(() => {
    setFinished([null, null]);
    setError(null);
    setRunning(true);
    clients.forEach((client, i) => {
      // The compact model gives the same run as the object model, faster.
      client.load(scenario, rules[i]!, "compact");
      client.advance(COMPARISON_TICKS);
    });
  }, [clients, scenario, rules]);

  return { histories, running, error, run };
}

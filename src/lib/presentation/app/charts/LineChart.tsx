import {
  CartesianGrid,
  Label,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SPECIES } from "../../../animal";
import type { PopulationHistory } from "../../../application";
import { SPECIES_COLORS } from "../jar/constants/jarRenderer";
import type { Series, LineChartProps } from "./interfaces/lineChart";
import { DASH, LEGEND_HEIGHT, MAX_STRETCHES } from "./constants/lineChart";
import { pickRows } from "./pickRows";

/** One line per species, from a population history. */
export function speciesSeries(history: PopulationHistory, labelPrefix = "", dashed = false): Series[] {
  return SPECIES.map((s) => ({
    label: `${labelPrefix}${SPECIES_COLORS[s].label}`,
    color: SPECIES_COLORS[s].line,
    dashed,
    values: history.map((h) => h[s]),
  }));
}

/** A line chart with a legend and a hover tooltip, drawn by Recharts. */
export function LineChart({ series, x, width = 640, height = 260, xLabel }: LineChartProps) {
  const length = Math.max(0, ...series.map((s) => s.values.length));
  const xAt = (i: number) => x?.[i] ?? i;
  // Recharts wants one row per x, with a column per series.
  const rows = pickRows(series, length, MAX_STRETCHES).map((i) => ({
    x: xAt(i),
    ...Object.fromEntries(series.map((s, j) => [j, s.values[i] ?? null])),
  }));
  const xMin = length > 0 ? xAt(0) : 0;
  const xMax = Math.max(xMin + 1, length > 0 ? xAt(length - 1) : 0);
  const total = height + LEGEND_HEIGHT;

  return (
    <div className="chart" role="img" aria-label="Population over time">
      {/* initialDimension is the size used before the page has been measured. */}
      <ResponsiveContainer width="100%" aspect={width / total} initialDimension={{ width, height: total }}>
        <RechartsLineChart data={rows} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="x" type="number" domain={[xMin, xMax]} height={xLabel ? 36 : 24}>
            {xLabel && <Label value={xLabel} position="insideBottom" className="axis-label" />}
          </XAxis>
          <YAxis width={48} domain={[0, "auto"]} />
          <Tooltip
            isAnimationActive={false}
            itemSorter={() => 0}
            formatter={(value) => Math.round(Number(value) * 100) / 100}
            labelFormatter={(x) => (xLabel ? `${xLabel}: ${x}` : x)}
          />
          <Legend
            height={LEGEND_HEIGHT}
            iconType="plainline"
            itemSorter={null} // Keep the order of `series`, not alphabetical.
            formatter={(label) => <span className="legend-label">{label}</span>}
          />
          {series.map((s, i) => (
            <Line
              key={i}
              dataKey={i}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? DASH : undefined}
              dot={false}
              // The chart redraws many times a second, so no animation.
              isAnimationActive={false}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

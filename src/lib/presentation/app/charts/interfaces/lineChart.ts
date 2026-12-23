export interface Series {
  label: string;
  /** Any CSS colour, including a variable such as "var(--fox)". */
  color: string;
  dashed?: boolean;
  /** One value per x. Null means "no reading": the line has a gap there. */
  values: readonly (number | null)[];
}

export interface LineChartProps {
  series: readonly Series[];
  /** The x of each value, in increasing order (for samples that skip some x). Default: the value's index. */
  x?: readonly number[];
  width?: number;
  height?: number;
  xLabel?: string;
}

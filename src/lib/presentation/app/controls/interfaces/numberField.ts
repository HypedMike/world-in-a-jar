import type { ReactNode } from "react";

export interface NumberFieldProps {
  label: ReactNode;
  value: number;
  min: number;
  max?: number;
  step: number;
  /** Round to a whole number before checking the range. */
  whole: boolean;
  onCommit: (value: number) => void;
  hint?: ReactNode;
}

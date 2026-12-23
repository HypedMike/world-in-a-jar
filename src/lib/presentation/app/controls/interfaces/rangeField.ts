import type { ReactNode } from "react";

export interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits: number;
  onCommit: (value: number) => void;
  hint?: ReactNode;
}

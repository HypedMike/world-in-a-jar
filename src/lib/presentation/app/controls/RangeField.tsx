import { useRef, useState } from "react";
import { useNativeChange } from "./useNativeChange";
import type { RangeFieldProps } from "./interfaces/rangeField";

/** A slider whose label follows it while dragging; the value is committed on release. */
export function RangeField({ label, value, min, max, step, digits, onCommit, hint }: RangeFieldProps) {
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  useNativeChange(input, (el) => onCommit(Number(el.value)));

  return (
    <label>
      <span>
        {label}: <output>{draft.toFixed(digits)}</output>
      </span>
      <input
        ref={input}
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(e) => setDraft(Number(e.target.value))}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

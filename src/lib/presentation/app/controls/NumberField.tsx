import { useEffect, useRef } from "react";
import { useNativeChange } from "./useNativeChange";
import type { NumberFieldProps } from "./interfaces/numberField";

/**
 * A number input bound to one rule: a valid committed value (min..max,
 * rounded when `whole`) is passed to onCommit; anything else puts back the
 * current value.
 */
export function NumberField({ label, value, min, max = Infinity, step, whole, onCommit, hint }: NumberFieldProps) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (input.current) input.current.value = String(value);
  }, [value]);

  useNativeChange(input, (el) => {
    const raw = Number(el.value);
    const next = whole ? Math.round(raw) : raw;
    if (el.value.trim() === "" || !Number.isFinite(next) || next < min || next > max) {
      el.value = String(value); // reject, keep the current rule
      return;
    }
    el.value = String(next);
    if (next !== value) onCommit(next);
  });

  return (
    <label>
      {label}
      <input
        ref={input}
        type="number"
        min={min}
        max={Number.isFinite(max) ? max : 10000}
        step={step}
        defaultValue={value}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

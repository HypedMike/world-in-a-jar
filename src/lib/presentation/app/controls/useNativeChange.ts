import { useEffect, useRef, type RefObject } from "react";

/**
 * Listens to the DOM's own "change" event. React's onChange fires on every
 * keystroke or slider move; the native event fires only when the user commits
 * a value (slider released, Enter, blur, spinner click), which is when the
 * jar should replay.
 */
export function useNativeChange<T extends HTMLInputElement | HTMLSelectElement>(
  ref: RefObject<T | null>,
  onChange: (el: T) => void,
): void {
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const listener = () => handler.current(el);
    el.addEventListener("change", listener);
    return () => el.removeEventListener("change", listener);
  }, [ref]);
}

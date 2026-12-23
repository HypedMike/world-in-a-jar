import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { TabsProps } from "./interfaces/tabs";

/**
 * Tabs that show one panel at a time. Only the selected panel is rendered.
 * Follows the WAI-ARIA tabs pattern: arrow keys, Home and End move between tabs.
 */
export function Tabs({ label, tabs, defaultTab }: TabsProps) {
  const [selected, setSelected] = useState(defaultTab ?? tabs[0]!.id);
  const base = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const current = tabs.find((t) => t.id === selected) ?? tabs[0]!;

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setSelected(tabs[next]!.id);
    buttons.current[next]?.focus();
  };

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tab-list">
        {tabs.map((tab, i) => {
          const active = tab.id === current.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              className="tab"
              onClick={() => setSelected(tab.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${base}-panel-${current.id}`}
        aria-labelledby={`${base}-tab-${current.id}`}
        className="tab-panel"
      >
        {current.content}
      </div>
    </div>
  );
}

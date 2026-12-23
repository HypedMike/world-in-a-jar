import { useEffect, useState } from "react";
import type { Theme } from "./interfaces/theme";
import { STORAGE_KEY } from "./constants/theme";

function storedTheme(): Theme {
  try {
    const t = globalThis.localStorage?.getItem(STORAGE_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

/** The chosen theme, applied as `data-theme` on <html> and remembered between visits. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(storedTheme);

  useEffect(() => {
    const root = document.documentElement;
    try {
      if (theme === "system") {
        delete root.dataset.theme;
        localStorage.removeItem(STORAGE_KEY);
      } else {
        root.dataset.theme = theme;
        localStorage.setItem(STORAGE_KEY, theme);
      }
    } catch {
      // Storage can be unavailable (private mode): the theme still applies for this visit.
    }
  }, [theme]);

  return [theme, setTheme];
}

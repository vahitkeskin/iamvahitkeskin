import { useEffect, useState } from "react";
import { applyTheme, persistTheme, readStoredTheme } from "../lib/theme";
import type { ThemePreference } from "../types";

export function useTheme(): {
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
} {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredTheme());

  useEffect(() => {
    applyTheme(preference);
    persistTheme(preference);
  }, [preference]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (preference === "system") {
        applyTheme("system");
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  return {
    preference,
    setPreference: setPreferenceState,
  };
}

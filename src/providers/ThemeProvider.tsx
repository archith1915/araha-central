import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Theme } from "@radix-ui/themes";

export type ArahaTheme = "white" | "black" | "sepia";

type ThemeContextValue = {
  theme: ArahaTheme;
  setTheme: (theme: ArahaTheme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "araha-central-theme";

function readSavedTheme(): ArahaTheme {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "white" || saved === "black" || saved === "sepia") return saved;
  } catch {
    // Storage may be unavailable; use the default theme.
  }
  return "white";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ArahaTheme>(readSavedTheme);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The selected theme remains active for this session.
    }
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      <Theme
        appearance={theme === "black" ? "dark" : "light"}
        grayColor={theme === "sepia" ? "sand" : "gray"}
        accentColor="olive"
        radius="large"
        scaling="100%"
      >
        {children}
      </Theme>
    </ThemeContext.Provider>
  );
}

export function useArahaTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useArahaTheme must be used inside ThemeProvider.");
  return value;
}

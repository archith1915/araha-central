import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createTheme, MantineProvider, type CSSVariablesResolver } from "@mantine/core";

export type ArahaTheme = "white" | "black" | "sepia";

type ThemeContextValue = {
  theme: ArahaTheme;
  setTheme: (theme: ArahaTheme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "araha-central-theme";

const mantineTheme = createTheme({
  fontFamily: '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  headings: {
    fontFamily: '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontWeight: "500"
  },
  primaryColor: "olive",
  colors: {
    olive: [
      "#f5f6ef",
      "#e9ecdc",
      "#d7dec0",
      "#c2ce9f",
      "#adbd80",
      "#98aa65",
      "#7e914f",
      "#667640",
      "#515e36",
      "#424d2e"
    ]
  },
  defaultRadius: "sm",
  components: {
    Button: { defaultProps: { size: "sm" } },
    ActionIcon: { defaultProps: { size: "sm" } },
    TextInput: { defaultProps: { size: "sm" } },
    PasswordInput: { defaultProps: { size: "sm" } },
    Select: { defaultProps: { size: "sm" } },
    Textarea: { defaultProps: { size: "sm" } }
  }
});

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
  const sepiaLightVariables: Record<string, string> = theme === "sepia" ? {
      "--mantine-color-body": "#f5f0e6",
      "--mantine-color-text": "#39352e",
      "--mantine-color-default": "#fbf8f1",
      "--mantine-color-default-hover": "#f1ebdf",
      "--mantine-color-default-color": "#39352e",
      "--mantine-color-default-border": "#e2d8c8",
      "--mantine-color-dimmed": "#7a7164",
      "--mantine-color-placeholder": "#918777"
    } : {};
  const sepiaVariables: CSSVariablesResolver = () => ({
    variables: {},
    light: sepiaLightVariables,
    dark: {}
  });

  return (
    <ThemeContext.Provider value={value}>
      <MantineProvider
        theme={mantineTheme}
        forceColorScheme={theme === "black" ? "dark" : "light"}
        cssVariablesResolver={sepiaVariables}
      >
        {children}
      </MantineProvider>
    </ThemeContext.Provider>
  );
}

export function useArahaTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useArahaTheme must be used inside ThemeProvider.");
  return value;
}

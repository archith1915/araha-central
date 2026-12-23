import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules", "coverage", "android", "functions/lib"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.es2022 }
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "no-restricted-syntax": ["error",
        { selector: "JSXAttribute[name.name='style']", message: "Application-authored inline styles are prohibited. Use Radix Themes components." },
        { selector: "JSXAttribute[name.name='className']", message: "Application-authored class styling is prohibited. Use Radix Themes components." }
      ],
      "no-restricted-imports": ["error", {
        paths: [
          { name: "antd", message: "Radix Themes is the only UI system." },
          { name: "lucide-react", message: "Use the official Radix Icons package." },
          { name: "@tailwindcss/vite", message: "Tailwind is not part of this project." },
          { name: "tailwindcss", message: "Tailwind is not part of this project." },
          { name: "@mui/material", message: "Radix Themes is the only UI system." },
          { name: "@mantine/core", message: "Radix Themes is the only UI system." }
        ],
        patterns: ["@/components/ui/*", "shadcn", "nativewind"]
      }]
    }
  }
);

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
        { selector: "JSXAttribute[name.name='style']", message: "Raw inline CSS is prohibited. Use documented Mantine component props and theme tokens." },
        { selector: "JSXAttribute[name.name='className']", message: "Application-authored class styling is prohibited. Use documented Mantine components." }
      ],
      "no-restricted-imports": ["error", {
        paths: [
          { name: "antd", message: "Mantine is the only UI component library." },
          { name: "@radix-ui/themes", message: "Mantine is the only UI component library." },
          { name: "@radix-ui/react-icons", message: "Use the selected Tabler icon package." },
          { name: "@mui/material", message: "Mantine is the only UI component library." },
          { name: "@mantine/styles", message: "Use Mantine's documented theme API." },
          { name: "@tailwindcss/vite", message: "Tailwind is not part of this project." },
          { name: "tailwindcss", message: "Tailwind is not part of this project." },
          { name: "lucide-react", message: "Use the selected icon package." }
        ],
        patterns: ["@/components/ui/*", "shadcn", "nativewind"]
      }]
    }
  }
);

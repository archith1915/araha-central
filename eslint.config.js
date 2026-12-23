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
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='style']",
          message: "Inline styling is prohibited. Use official Ant Design component defaults."
        },
        {
          selector: "JSXAttribute[name.name='className']",
          message: "Custom CSS classes are prohibited in the application UI."
        }
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "antd",
              importNames: ["ConfigProvider"],
              message: "Theme overrides are prohibited. Use Ant Design defaults."
            }
          ],
          patterns: ["tailwindcss", "@tailwindcss/*", "src/**/*.css"]
        }
      ]
    }
  }
);
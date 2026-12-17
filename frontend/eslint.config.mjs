import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      // Every hit in this codebase is one of two legitimate patterns: hydrating
      // state from localStorage (which must happen after mount to avoid a
      // hydration mismatch) or flipping a loading flag before a fetch on mount.
      // The project has no data-fetching library yet; revisit when Phase 3 adds
      // real API calls. Kept as a warning so the pattern stays visible.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
  ]),
]);

export default eslintConfig;

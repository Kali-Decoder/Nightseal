import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Vitest configuration for the web-app.
 *
 * Resolves the `@/*` path alias (mirrors tsconfig.json) and enables an
 * automatic JSX transform, because the shared tsconfig sets
 * `jsx: "preserve"` for Next.js.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  oxc: {
    jsx: { runtime: "automatic" },
  },
  test: {
    setupFiles: ["./vitest.setup.ts"],
  },
});

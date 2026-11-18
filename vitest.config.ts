import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  // tsconfig keeps JSX for Next ("preserve"); component tests need it compiled.
  esbuild: { jsx: "automatic" },
  test: { include: ["tests/unit/**/*.test.{ts,tsx}"], environment: "node" },
});

import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Minimal config: resolve the "@/..." alias so the code-under-test's transitive
// imports work. Tests live in tests/ and import ../src directly.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Only our own tests — never traced copies under .next/standalone.
    include: ["tests/**/*.test.ts"],
  },
});

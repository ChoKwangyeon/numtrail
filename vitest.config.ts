import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  server: { host: "127.0.0.1" },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    reporters: ["default"],
    api: false,
    pool: "threads",
  },
});

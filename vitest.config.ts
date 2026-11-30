import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // tsconfig uses jsx: "preserve" for Next; tests need real JSX compilation.
  esbuild: { jsx: "automatic" },
  // Tests never process CSS; an inline (empty) config stops Vite loading postcss.config.js.
  css: { postcss: { plugins: [] } },
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "src") },
      // Use the single-file CJS builds in tests. The ESM entries fan out into thousands
      // of modules (one per icon), which times out on slow OneDrive-synced disks.
      { find: /^lucide-react$/, replacement: path.resolve(__dirname, "node_modules/lucide-react/dist/cjs/lucide-react.js") },
      { find: /^motion\/react$/, replacement: path.resolve(__dirname, "node_modules/motion/dist/cjs/react.js") },
    ],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // The default forks pool intermittently fails with "UNKNOWN: unknown error, read"
    // when the project lives in a OneDrive-synced folder; threads loads reliably.
    pool: "threads",
  },
});

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Cross-origin isolation: lets the Monitor measure the simulation worker's
 * memory (`performance.measureUserAgentSpecificMemory`). Any host that serves
 * the built site needs to send the same headers for that reading to work.
 */
const isolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  plugins: [react()],
  server: { headers: isolation },
  preview: { headers: isolation },
  worker: { format: "es" },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});

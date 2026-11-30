/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The dev server proxies /api to the mergewise service (default port 8766). Point it elsewhere, for example
// at `mergewise dev-stub --port 8777`, with MERGEWISE_API_URL.
const apiTarget = process.env.MERGEWISE_API_URL ?? "http://127.0.0.1:8766";

// No other page may frame the dashboard (clickjacking Approve, Undo, Remove).
const headers = { "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'" };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Absolute asset paths: the service serves index.html for any path, so /reviews/41 must still find /assets.
  base: "/",
  server: {
    port: 5173,
    strictPort: true,
    headers,
    proxy: { "/api": { target: apiTarget, changeOrigin: true } },
  },
  preview: { headers },
  test: {
    environment: "jsdom",
    env: { TZ: "UTC" },
    setupFiles: ["src/test/setup.ts"],
  },
});

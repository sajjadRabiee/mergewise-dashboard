/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The dev server proxies /api to the mergewise service. Point it elsewhere with MERGEWISE_API_URL.
const apiTarget = process.env.MERGEWISE_API_URL ?? "http://127.0.0.1:8777";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": { target: apiTarget, changeOrigin: true } },
  },
  test: {
    environment: "jsdom",
    env: { TZ: "UTC" },
    setupFiles: ["src/test/setup.ts"],
  },
});

/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the Vite server forwards /api to Spring Boot, so the browser only ever talks to one origin.
// API_PROXY_TARGET is set by compose.dev.yaml (http://backend:8080); locally it defaults to localhost.
const target = process.env.API_PROXY_TARGET ?? "http://localhost:8080";

// The browser sees a single origin, so the forwarded request is not cross-origin. Dropping the Origin header keeps
// Spring's CORS filter (which only allows the configured origins) from rejecting POSTs that arrive via this proxy.
const proxy = {
  "/api": {
    target,
    changeOrigin: true,
    configure: (p: { on: (e: "proxyReq", cb: (req: { removeHeader: (h: string) => void }) => void) => void }) =>
      p.on("proxyReq", (req) => req.removeHeader("origin")),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, proxy },
  preview: { port: 4173, proxy },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
});

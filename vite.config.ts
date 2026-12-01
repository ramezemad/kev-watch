/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Production security headers live in vercel.json. `vite preview` serves the
// same headers so the CSP can be tested locally before deploying.
const vercel = JSON.parse(readFileSync(new URL("./vercel.json", import.meta.url), "utf8")) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const securityHeaders = Object.fromEntries(
  vercel.headers.flatMap((rule) => rule.headers.map((h) => [h.key, h.value])),
);
// HSTS and upgrade-insecure-requests would break plain-http localhost.
delete securityHeaders["Strict-Transport-Security"];
securityHeaders["Content-Security-Policy"] = securityHeaders["Content-Security-Policy"]!.replace(
  "; upgrade-insecure-requests",
  "",
);

export default defineConfig({
  plugins: [react()],
  preview: { headers: securityHeaders },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    restoreMocks: true,
  },
});

import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const hasCloudflareWorker =
  !process.env.VERCEL &&
  fs.existsSync(path.resolve("wrangler.jsonc")) &&
  fs.existsSync(path.resolve("worker/index.ts"));

export default defineConfig(async () => {
  const workerPlugins = hasCloudflareWorker
    ? [(await import("@cloudflare/vite-plugin")).cloudflare()]
    : [];

  return {
    plugins: [react(), tailwindcss(), ...workerPlugins],
    server: {
      port: 5173,
      strictPort: false,
    },
    build: {
      target: "esnext",
    },
  };
});

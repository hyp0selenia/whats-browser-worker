import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "whats-browser-worker",
    entrypoint: "./worker.js",
    compatibilityDate: "2026-12-19",
    workersDev: true,
  },
});

import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: 0,
  use: { baseURL: "http://127.0.0.1:5173", browserName: "chromium", viewport: { width: 1280, height: 800 } },
  webServer: {
    command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort",
    url: "http://127.0.0.1:5173/catalogo.html",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})

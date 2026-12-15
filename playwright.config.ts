import { defineConfig } from "@playwright/test";
import { join } from "node:path";

// Une base par exécution : le serveur web démarre avant globalSetup et garde le fichier ouvert.
const E2E_DB = process.env.CIVIQUE_DB_E2E ?? join(process.cwd(), "data/db", `e2e-${Date.now()}.sqlite`);
process.env.CIVIQUE_DB_E2E = E2E_DB;
process.env.CIVIQUE_DB = E2E_DB;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  globalSetup: "./tests/e2e/global-setup.ts",
  use: { baseURL: "http://localhost:3100", channel: process.env.PW_CHANNEL ?? "msedge", locale: "fr-FR" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100", reuseExistingServer: false, env: { CIVIQUE_DB: E2E_DB }, timeout: 120000 },
});

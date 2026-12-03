import { defineConfig, devices } from "@playwright/test";
import { E2E_ENV, E2E_PORT } from "./e2e/env";

/**
 * Tests de bout en bout sur une base PostgreSQL DÉDIÉE (jamais la base de développement) :
 * migration + données de démo + compte admin de test, puis build de production et `next start`.
 * Les fichiers s'exécutent dans l'ordre (01 → 06) car certains modifient la base.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  timeout: 30_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    locale: "fr-FR",
    trace: "off",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: `npm run e2e:prepare && npx next build && npx next start -p ${E2E_PORT}`,
    url: `http://localhost:${E2E_PORT}`,
    env: E2E_ENV,
    timeout: 300_000,
    // E2E_REUSE=1 : réutilise un serveur déjà lancé sur le port (itérations locales rapides)
    reuseExistingServer: process.env.E2E_REUSE === "1",
    stdout: "ignore",
    stderr: "pipe",
  },
});

import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const launchOptions = !process.env.CI && existsSync(localChromePath)
  ? { executablePath: localChromePath }
  : {};
const apiPython =
  process.platform === "win32" ? ".venv\\Scripts\\python.exe" : ".venv/bin/python";
const playwrightDataDir = join(tmpdir(), `polymer-scope-playwright-${process.pid}`);
const playwrightDatabase = join(playwrightDataDir, "api.db").replaceAll("\\", "/");
const playwrightStorage = join(playwrightDataDir, "storage");

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 2,
  expect: {
    timeout: 10_000,
  },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions,
  },
  projects: [
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 7"],
      },
    },
  ],
  webServer: [
    {
      command: "pnpm dev --hostname 127.0.0.1 --port 3000",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command:
        `${apiPython} -m uvicorn app.main:app --host 127.0.0.1 --port 8000`,
      cwd: "services/api",
      url: "http://127.0.0.1:8000/health",
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        POLYMER_SCOPE_DATABASE_URL: `sqlite+aiosqlite:///${playwrightDatabase}`,
        POLYMER_SCOPE_STORAGE_DIR: playwrightStorage,
        POLYMER_SCOPE_MODELING_SERVICE_URL: "http://127.0.0.1:8101",
      },
    },
    {
      command:
        `${apiPython} -m uvicorn app.main:app --host 127.0.0.1 --port 8101`,
      cwd: "services/modeling",
      url: "http://127.0.0.1:8101/health",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});

import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.TEST_SITE_PORT || 4173);
const basePath = process.env.NEXT_PUBLIC_SITE_BASE_PATH ?? "";
const browserChannel = process.env.PLAYWRIGHT_USE_SYSTEM_CHROME
  ? "chrome"
  : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  // 浏览器上下文共享系统剪贴板，并行执行会覆盖其他用例刚复制的内容。
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${port}${basePath}/`,
    channel: browserChannel,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/e2e/static-server.mjs",
    env: {
      NEXT_PUBLIC_SITE_BASE_PATH: basePath,
      TEST_SITE_PORT: String(port),
    },
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    url: `http://127.0.0.1:${port}${basePath}/`,
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
  ],
});

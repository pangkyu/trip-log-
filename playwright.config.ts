import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
/** 실제 배포(GitHub Pages)와 같은 하위 경로에서 테스트한다. vite.config.ts의 base와 같아야 한다. */
const APP_URL = `http://localhost:${PORT}/trip-log-/`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  use: { baseURL: APP_URL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: APP_URL,
    reuseExistingServer: false,
  },
});

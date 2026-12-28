import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** GitHub Pages 주소 pangkyu.github.io/trip-log-/ 의 하위 경로. playwright.config.ts의 APP_URL과 같아야 한다. */
const BASE_PATH = "/trip-log-/";

export default defineConfig({
  base: BASE_PATH,
  plugins: [react()],
  worker: { format: "es" },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});

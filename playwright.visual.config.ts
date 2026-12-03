import { defineConfig, devices } from "@playwright/test";
import functional from "./playwright.config";

export default defineConfig({
  ...functional,
  testDir: "./tests/visual",
  testMatch: "**/*.visual.ts",
  snapshotPathTemplate: "{testDir}/baselines/{projectName}/{arg}{ext}",
  updateSnapshots: "none",
  outputDir: "test-results/visual",
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.001,
      threshold: 0.15,
    },
  },
  use: {
    ...functional.use,
    locale: "es-CL",
    timezoneId: "America/Santiago",
    colorScheme: "dark",
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: 1,
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      },
    },
  ],
});

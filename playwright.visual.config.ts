import { defineConfig } from "@playwright/test";
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.FOLIO_VISUAL_ROOT;
const phase = process.env.FOLIO_CAPTURE_PHASE;
if (!root || !isAbsolute(root) || !phase || !["reference", "before", "after"].includes(phase)) {
  throw new Error("Initialize a fresh FOLIO_VISUAL_ROOT and select an explicit capture phase");
}
const plan = JSON.parse(readFileSync(join(root, "plan.json"), "utf8"));
const marker = JSON.parse(readFileSync(join(root, phase, "phase.json"), "utf8"));
if (
  marker.runId !== plan.runId ||
  marker.phase !== phase ||
  plan.runId !== process.env.FOLIO_VISUAL_RUN_ID ||
  plan.harnessCommit !== process.env.FOLIO_HARNESS_COMMIT ||
  plan.phases.find((value: { phase: string }) => value.phase === phase)?.sourceCommit !==
    process.env.FOLIO_EXPECTED_SOURCE_COMMIT ||
  marker.sourceCommit !== process.env.FOLIO_EXPECTED_SOURCE_COMMIT
) {
  throw new Error("Capture environment does not match the immutable plan");
}

export default defineConfig({
  testDir: fileURLToPath(new URL("./tests/visual", import.meta.url)),
  testMatch: "capture.spec.ts",
  outputDir: join(root, phase, "tests"),
  forbidOnly: true,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  globalTimeout: 5 * 60_000,
  expect: { timeout: 5_000 },
  reporter: [["list"], ["json", { outputFile: join(root, phase, "results.json") }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    browserName: "chromium",
    locale: "en-US",
    timezoneId: "UTC",
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
    trace: "on",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-light",
      use: { viewport: { width: 1440, height: 900 }, colorScheme: "light" },
    },
    { name: "desktop-dark", use: { viewport: { width: 1440, height: 900 }, colorScheme: "dark" } },
    {
      name: "mobile-light",
      use: {
        viewport: { width: 390, height: 844 },
        colorScheme: "light",
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "mobile-dark",
      use: {
        viewport: { width: 390, height: 844 },
        colorScheme: "dark",
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "bun run preview --host 127.0.0.1 --port 4173",
    // The harness lives in the candidate, while the served source is the actual phase checkout.
    cwd: process.cwd(),
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: false,
    timeout: 30_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});

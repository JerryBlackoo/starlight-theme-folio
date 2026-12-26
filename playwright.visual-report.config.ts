import { defineConfig } from "@playwright/test";
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROJECTS } from "./scripts/visual-capture-bundle.mjs";
import { SCENARIOS } from "./scripts/visual-report.mjs";

const root = process.env.FOLIO_REPORT_ROOT;
const phase = process.env.FOLIO_REPORT_SCENARIO;
if (!root || !isAbsolute(root) || !phase || !SCENARIOS.includes(phase)) {
  throw new Error("Initialize an exclusive F043 report and select an explicit scenario");
}
const plan = JSON.parse(readFileSync(join(root, "plan.json"), "utf8"));
const phaseDirectory = join(
  root,
  ["reference", "before", "after"].includes(phase) ? "clean" : "probes",
  phase
);
const marker = JSON.parse(readFileSync(join(phaseDirectory, "phase.json"), "utf8"));
if (
  marker.runId !== plan.runId ||
  marker.phase !== phase ||
  marker.sourceCommit !== process.env.FOLIO_EXPECTED_SOURCE_COMMIT ||
  plan.candidateCommit !== process.env.FOLIO_HARNESS_COMMIT ||
  plan.runId !== process.env.FOLIO_VISUAL_RUN_ID
) {
  throw new Error("F043 environment does not match the immutable scenario marker");
}

export default defineConfig({
  testDir: fileURLToPath(new URL("./tests/visual", import.meta.url)),
  testMatch: "report.spec.ts",
  outputDir: join(phaseDirectory, "tests"),
  forbidOnly: true,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  globalTimeout: 5 * 60_000,
  expect: { timeout: 5_000 },
  reporter: [["list"], ["json", { outputFile: join(phaseDirectory, "results.json") }]],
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
  projects: PROJECTS.map(project => ({
    name: project.name,
    use: {
      viewport: project.viewport,
      colorScheme: project.theme === "dark" ? "dark" : "light",
      isMobile: project.name.startsWith("mobile"),
      hasTouch: project.name.startsWith("mobile"),
    },
  })),
  webServer: {
    command: "bun run preview --host 127.0.0.1 --port 4173",
    cwd: process.cwd(),
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: false,
    timeout: 30_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});

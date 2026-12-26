import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
function executeBrowser(cwd) {
  return spawnSync(
    process.execPath,
    [require.resolve("@playwright/test/cli"), "test", "--project=desktop-light"],
    { cwd, stdio: "inherit", env: { ...process.env, FOLIO_E2E_GATE_PROBE: "1" } }
  );
}

// Runner injection is for isolated regression tests; the CLI always launches Playwright.
export async function verifyBrowserFailureGate({ cwd, runBrowser = executeBrowser }) {
  const proofPath = path.join(cwd, "test-results/gate-proof.json");
  const outputPath = path.join(cwd, "test-results/gate-probe");
  await rm(proofPath, { force: true });
  await rm(outputPath, { recursive: true, force: true });
  await rm(path.join(cwd, "playwright-report/gate-probe"), { recursive: true, force: true });

  const result = await runBrowser(cwd);
  if (result.error || result.signal || result.status !== 1) {
    throw new Error(`Expected the deliberate browser assertion to exit 1; got ${result.status}`);
  }

  const report = JSON.parse(await readFile(path.join(outputPath, "results.json"), "utf8"));
  if (!Array.isArray(report.errors) || report.errors.length !== 0) {
    throw new Error("Probe report has global errors or is missing its global errors array");
  }
  const tests = [];
  function collect(suites) {
    for (const suite of suites) {
      for (const spec of suite.specs ?? []) tests.push(...spec.tests);
      collect(suite.suites ?? []);
    }
  }
  collect(report.suites);
  const errors = tests.flatMap(test => test.results.flatMap(run => run.errors ?? []));
  if (
    report.stats.unexpected !== 1 ||
    report.stats.expected !== 0 ||
    report.stats.skipped !== 0 ||
    tests.length !== 1 ||
    errors.length !== 1 ||
    !errors[0].message?.includes("F041_EXPECTED_GATE_PROBE")
  ) {
    throw new Error("Probe did not fail at exactly the deliberate assertion; inspect its report");
  }

  const artifacts = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(file);
      else if (entry.name === "trace.zip" || entry.name.endsWith(".png")) {
        const bytes = await readFile(file);
        if (bytes.length === 0) throw new Error(`Empty evidence file: ${file}`);
        artifacts.push({
          path: path.relative(cwd, file).split(path.sep).join("/"),
          bytes: bytes.length,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        });
      }
    }
  }
  await walk(outputPath);
  if (
    !artifacts.some(file => file.path.endsWith("trace.zip")) ||
    !artifacts.some(file => file.path.endsWith(".png"))
  ) {
    throw new Error(
      "A nonempty trace and screenshot are both required for the failed browser gate"
    );
  }
  const proof = {
    featureId: "F041.failure-gate",
    observedExitCode: 1,
    assertionMarker: "F041_EXPECTED_GATE_PROBE",
    artifacts,
  };
  await writeFile(proofPath, `${JSON.stringify(proof, null, 2)}\n`);
  return proof;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await verifyBrowserFailureGate({ cwd: process.cwd() });
  console.log(
    "F-041: deliberate browser failure exited 1; assertion, trace and screenshot verified."
  );
}

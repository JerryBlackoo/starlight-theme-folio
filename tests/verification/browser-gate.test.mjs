import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { verifyBrowserFailureGate } from "../../scripts/verify-browser-gate.mjs";

async function workspace(t) {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "folio-gate-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  return cwd;
}

async function writeProbeOutput(cwd, { errors = [], artifacts = true, omitErrors = false } = {}) {
  const output = path.join(cwd, "test-results/gate-probe");
  await mkdir(output, { recursive: true });
  const report = {
    stats: { unexpected: 1, expected: 0, skipped: 0 },
    errors,
    suites: [
      {
        specs: [
          {
            tests: [{ results: [{ errors: [{ message: "F041_EXPECTED_GATE_PROBE" }] }] }],
          },
        ],
      },
    ],
  };
  if (omitErrors) delete report.errors;
  await writeFile(path.join(output, "results.json"), JSON.stringify(report));
  if (artifacts) {
    // These bytes test file freshness only and are never treated as browser evidence.
    await writeFile(path.join(output, "test-failed-1.png"), "unit fixture screenshot bytes");
    await writeFile(path.join(output, "trace.zip"), "unit fixture trace bytes");
  }
  return { status: 1, signal: null };
}

test("accepts one deliberate failure with fresh artifacts and no global errors", async t => {
  const cwd = await workspace(t);
  const proof = await verifyBrowserFailureGate({ cwd, runBrowser: writeProbeOutput });
  assert.equal(proof.observedExitCode, 1);
  assert.equal(proof.artifacts.length, 2);
  assert.deepEqual(
    JSON.parse(await readFile(path.join(cwd, "test-results/gate-proof.json"), "utf8")),
    proof
  );
});

test("a repeated run cannot reuse the previous trace, screenshot or proof", async t => {
  const cwd = await workspace(t);
  await verifyBrowserFailureGate({ cwd, runBrowser: writeProbeOutput });
  const html = path.join(cwd, "playwright-report/gate-probe");
  await mkdir(html, { recursive: true });
  await writeFile(path.join(html, "index.html"), "stale unit fixture report");

  await assert.rejects(
    verifyBrowserFailureGate({
      cwd,
      runBrowser: async root => {
        for (const old of [
          "test-results/gate-proof.json",
          "test-results/gate-probe/results.json",
          "test-results/gate-probe/trace.zip",
          "test-results/gate-probe/test-failed-1.png",
          "playwright-report/gate-probe/index.html",
        ]) {
          await assert.rejects(readFile(path.join(root, old)), { code: "ENOENT" });
        }
        return writeProbeOutput(root, { artifacts: false });
      },
    }),
    /A nonempty trace and screenshot are both required/
  );
  await assert.rejects(readFile(path.join(cwd, "test-results/gate-proof.json")), {
    code: "ENOENT",
  });
});

test("rejects global errors even when the intended assertion and artifacts exist", async t => {
  const cwd = await workspace(t);
  await assert.rejects(
    verifyBrowserFailureGate({
      cwd,
      runBrowser: root =>
        writeProbeOutput(root, { errors: [{ message: "global teardown failed" }] }),
    }),
    /Probe report has global errors/
  );
  await assert.rejects(readFile(path.join(cwd, "test-results/gate-proof.json")), {
    code: "ENOENT",
  });
});

test("rejects a report that omits the global errors field", async t => {
  const cwd = await workspace(t);
  await assert.rejects(
    verifyBrowserFailureGate({
      cwd,
      runBrowser: root => writeProbeOutput(root, { omitErrors: true }),
    }),
    /missing its global errors array/
  );
});

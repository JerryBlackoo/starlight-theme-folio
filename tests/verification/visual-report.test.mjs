import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  POLICY,
  pixelDifference,
  comparable,
  classifyComparison,
  validateCaptureInterval,
  validateRun,
  requireDetected,
  evidenceFile,
} from "../../scripts/visual-report.mjs";
import { PROJECTS } from "../../scripts/visual-capture-bundle.mjs";

test("zero tolerance keeps identical RGBA pixels and reports no region", () => {
  const left = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
  const result = pixelDifference({ left, right: left.slice(), width: 2, height: 1 });
  assert.equal(result.changedPixels, 0);
  assert.equal(result.bounds, null);
  assert.deepEqual(POLICY, {
    channelTolerance: 0,
    allowedChangedPixels: 0,
    masks: [],
    crops: [],
    resize: false,
  });
});
test("one channel change is a failure and has exact bounds", () => {
  const left = new Uint8ClampedArray(4 * 4 * 3),
    right = left.slice();
  right[(2 * 4 + 3) * 4 + 1] = 1;
  const result = pixelDifference({ left, right, width: 4, height: 3 });
  assert.equal(result.changedPixels, 1);
  assert.deepEqual(result.bounds, { x: 3, y: 2, width: 1, height: 1 });
  assert.deepEqual([...result.pixels.slice((2 * 4 + 3) * 4)], [220, 30, 60, 255]);
});
test("alpha and separated regions both contribute without ignored edges", () => {
  const left = new Uint8ClampedArray(4 * 3 * 2),
    right = left.slice();
  right[3] = 255;
  right[right.length - 1] = 1;
  const result = pixelDifference({ left, right, width: 3, height: 2 });
  assert.equal(result.changedPixels, 2);
  assert.deepEqual(result.bounds, { x: 0, y: 0, width: 3, height: 2 });
});
test("invalid pixel buffers are rejected", () => {
  assert.throws(
    () => pixelDifference({ left: [], right: [], width: 0, height: 1 }),
    /Invalid RGBA/
  );
  assert.throws(
    () => pixelDifference({ left: [0], right: [0], width: 1, height: 1 }),
    /Invalid RGBA/
  );
});

const matching = () => ({
  fixtureHashes: { fixture: "a" },
  viewport: { width: 390, height: 844 },
  theme: "dark",
  environment: { browserVersion: "pinned", locale: "en-US" },
  fontAssets: { font: "b" },
  loadedFonts: [],
  fontResources: [],
});
test("identical full environments may compare pixels", () =>
  assert.deepEqual(comparable(matching(), matching()), { pixels: true, differences: [] }));
for (const field of Object.keys(matching())) {
  test(`different ${field} refuses pixel acceptance`, () => {
    const other = matching();
    other[field] = "different";
    assert.deepEqual(comparable(matching(), other), { pixels: false, differences: [field] });
  });
}
test("omitted fields on both sides never count as compatibility", () =>
  assert.equal(comparable({}, {}).pixels, false));
test("a failed interaction rejects identical pixels", () => {
  assert.deepEqual(
    classifyComparison({
      compatible: true,
      changedPixels: 0,
      dimensionChanged: false,
      leftStatus: "passed",
      rightStatus: "failed",
    }),
    { status: "FAIL", reasons: ["browser-assertion-failed"] }
  );
});
for (const [name, changedPixels] of [
  ["missing", undefined],
  ["NaN", NaN],
  ["negative", -1],
  ["fractional", 0.5],
  ["infinite", Infinity],
  ["unsafe integer", Number.MAX_SAFE_INTEGER + 1],
  ["numeric string", "0"],
  ["null", null],
]) {
  test(`pixel classification rejects ${name} measurements`, () => {
    assert.throws(
      () =>
        classifyComparison({
          compatible: true,
          changedPixels,
          dimensionChanged: false,
          leftStatus: "passed",
          rightStatus: "passed",
        }),
      /nonnegative safe integer/
    );
  });
}
for (const dimensionChanged of [undefined, null, 0, "false"]) {
  test(`pixel classification rejects dimension flag ${String(dimensionChanged)}`, () => {
    assert.throws(
      () =>
        classifyComparison({
          compatible: true,
          changedPixels: 0,
          dimensionChanged,
          leftStatus: "passed",
          rightStatus: "passed",
        }),
      /Dimension change must be a boolean/
    );
  });
}
test("pixel classification rejects nonboolean compatibility", () => {
  for (const compatible of [undefined, null, 1, "true"]) {
    assert.throws(
      () =>
        classifyComparison({
          compatible,
          changedPixels: 0,
          dimensionChanged: false,
          leftStatus: "passed",
          rightStatus: "passed",
        }),
      /Comparability must be a boolean/
    );
  }
});

const actualInterval = () => ({
  preparedAt: "2026-12-26T04:53:50.000Z",
  resultStartedAt: "2026-12-26T04:53:53.716Z",
  operationStartedAt: "2026-12-26T04:53:54.000Z",
  capturedAt: "2026-12-26T04:53:55.297Z",
  operationCompletedAt: "2026-12-26T04:53:55.400Z",
  runnerCompletedAt: "2026-12-26T04:54:01.816Z",
});
test("capture timing uses explicit lifecycle endpoints, not a timeout-slot duration", () => {
  const interval = actualInterval();
  assert(Date.parse(interval.capturedAt) > Date.parse(interval.resultStartedAt) + 1507);
  assert.deepEqual(validateCaptureInterval(interval), interval);
});
for (const [name, patch] of [
  ["stale result", { resultStartedAt: "2026-12-26T04:53:49.000Z" }],
  ["operation before result", { operationStartedAt: "2026-12-26T04:53:53.000Z" }],
  ["capture before operation", { capturedAt: "2026-12-26T04:53:53.900Z" }],
  ["capture after operation", { capturedAt: "2026-12-26T04:53:55.500Z" }],
  ["operation after runner", { operationCompletedAt: "2026-12-26T04:54:02.000Z" }],
  ["missing endpoint", { operationStartedAt: undefined }],
  ["noncanonical timezone", { operationStartedAt: "2026-12-26T04:53:54+00:00" }],
  ["invalid timestamp", { capturedAt: "invalid" }],
]) {
  test(`capture timing rejects ${name}`, () => {
    assert.throws(() => validateCaptureInterval({ ...actualInterval(), ...patch }));
  });
}
test("image dimension drift rejects even a transparent padded match", () =>
  assert.equal(
    classifyComparison({
      compatible: true,
      changedPixels: 0,
      dimensionChanged: true,
      leftStatus: "passed",
      rightStatus: "passed",
    }).status,
    "FAIL"
  ));
test("structural-only comparison cannot be automatically green", () =>
  assert.deepEqual(
    classifyComparison({ compatible: false, leftStatus: "passed", rightStatus: "passed" }),
    { status: "FAIL", reasons: ["pixel-inputs-incomparable"] }
  ));

function report(fault = false) {
  return {
    errors: [],
    stats: { expected: fault ? 0 : 4, unexpected: fault ? 4 : 0, skipped: 0, flaky: 0 },
    suites: [
      {
        specs: [
          {
            tests: PROJECTS.map(p => ({
              projectName: p.name,
              expectedStatus: "passed",
              status: fault ? "unexpected" : "expected",
              results: [
                {
                  retry: 0,
                  status: fault ? "failed" : "passed",
                  errors: fault
                    ? [{ message: "expect(locator).toBeVisible() failed: The sum is five." }]
                    : [],
                },
              ],
            })),
          },
        ],
      },
    ],
  };
}
test("four actual first-attempt passes are required for clean phases", () =>
  assert.equal(validateRun(report(), "after").length, 4));
test("only four actual named answer assertion failures count as the negative fixture", () =>
  assert.equal(validateRun(report(true), "interaction-defect").length, 4));
for (const [name, edit] of [
  ["global error", r => r.errors.push({ message: "unexpected setup error" })],
  ["skip", r => r.stats.skipped++],
  ["retry", r => r.suites[0].specs[0].tests[0].results[0].retry++],
  ["missing project", r => r.suites[0].specs[0].tests.pop()],
  ["expected-failure annotation", r => (r.suites[0].specs[0].tests[0].expectedStatus = "failed")],
  [
    "arbitrary failure",
    r => (r.suites[0].specs[0].tests[0].results[0].errors[0].message = "server unavailable"),
  ],
  [
    "additional assertion failure",
    r => r.suites[0].specs[0].tests[0].results[0].errors.push({ message: "page error" }),
  ],
]) {
  test(`negative fixture rejects ${name}`, () => {
    const value = report(true);
    edit(value);
    assert.throws(() => validateRun(value, "interaction-defect"));
  });
}
function detected(phase) {
  return {
    status: "FAIL",
    comparisons: PROJECTS.map(p => ({
      project: p.name,
      status: "FAIL",
      compatibility: { pixels: true },
      reasons: [phase === "layout-defect" ? "pixel-difference" : "browser-assertion-failed"],
      pixels: { changedPixels: 30, bounds: { x: 0, y: 1, width: 5, height: 6 } },
      right: { testStatus: "failed", injection: { blockedClicks: 1 } },
    })),
  };
}
test("layout and interaction detection retain failed reports", () => {
  requireDetected(detected("layout-defect"), "layout-defect");
  requireDetected(detected("interaction-defect"), "interaction-defect");
});
test("a green defective comparison is not accepted as a demonstration", () => {
  const value = detected("layout-defect");
  value.status = "PASS";
  assert.throws(() => requireDetected(value, "layout-defect"));
});
test("a mismatched font failure does not demonstrate layout defect detection", () => {
  const value = detected("layout-defect");
  value.comparisons[0].compatibility.pixels = false;
  assert.throws(() => requireDetected(value, "layout-defect"));
});
test("zero changed pixels cannot demonstrate the layout defect", () => {
  const value = detected("layout-defect");
  value.comparisons[0].pixels.changedPixels = 0;
  assert.throws(() => requireDetected(value, "layout-defect"));
});
test("evidence reads bind exact bytes and reject path escape, symlink, or empty data", () => {
  const root = mkdtempSync(join(tmpdir(), "folio-report-unit-"));
  try {
    writeFileSync(join(root, "a.json"), "{}\n");
    writeFileSync(join(root, "empty"), "");
    symlinkSync(join(root, "a.json"), join(root, "link"));
    assert.equal(evidenceFile(root, "a.json").bytes, 3);
    assert.throws(() => evidenceFile(root, "../escape"), /escaped/);
    assert.throws(() => evidenceFile(root, "link"), /Symlink/);
    assert.throws(() => evidenceFile(root, "empty"), /Empty/);
  } finally {
    rmSync(root, { recursive: true });
  }
});

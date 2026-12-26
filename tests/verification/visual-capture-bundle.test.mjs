import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { deflateSync } from "node:zlib";
import {
  compileCaptureBundle,
  FIXTURES,
  initCaptureBundle,
  PHASES,
  prepareCapturePhase,
  PROJECTS,
  STEPS,
  verifyCaptureBundle,
} from "../../scripts/visual-capture-bundle.mjs";

// These generated files test the validator, and are never browser acceptance evidence.
const base = "b".repeat(40);
const head = "a".repeat(40);
const origin = Date.parse("2026-12-26T00:00:00.000Z");
const date = milliseconds => new Date(origin + milliseconds);
const stamp = milliseconds => date(milliseconds).toISOString();
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const fixtureHashes = Object.fromEntries(FIXTURES.map(path => [path, sha(`unit-fixture:${path}`)]));
const options = {
  runId: "unit-fixture",
  baselineCommit: base,
  candidateCommit: head,
  baselineFixtureHashes: fixtureHashes,
  candidateFixtureHashes: fixtureHashes,
  now: date(0),
};
const finish = { now: date(5_000) };
const write = (path, bytes) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
};
const writeJSON = (path, value) => write(path, `${JSON.stringify(value, null, 2)}\n`);
const readJSON = path => JSON.parse(readFileSync(path, "utf8"));
const editJSON = (path, edit) => {
  const value = readJSON(path);
  edit(value);
  writeJSON(path, value);
};

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function makePng({ width, height }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.alloc((width * 3 + 1) * height))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pngs = new Map(PROJECTS.map(project => [project.name, makePng(project.viewport)]));
// Only the ZIP signature is part of the unit contract; real traces come from Playwright in CI.
const traceFixture = Buffer.from(`PK\u0003\u0004${"unit-format-fixture".repeat(3)}`);

function bundle(t) {
  const temporary = mkdtempSync(join(tmpdir(), "folio-visual-unit-"));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));
  const root = join(temporary, "run");
  initCaptureBundle(root, options);
  for (const [phaseIndex, phase] of PHASES.entries()) {
    const time = (phaseIndex + 1) * 1_000;
    prepareCapturePhase(root, phase, { now: date(time) });
    const sourceCommit = phase === "after" ? head : base;
    const tests = PROJECTS.map(project => {
      const output = join(root, phase, "tests", project.name);
      const name = `F042.capture-${phase}`;
      const png = pngs.get(project.name);
      const screenshotPath = join(output, `${name}.png`);
      const metadataPath = join(output, `${name}.json`);
      const proofRelative = `capture-attempts/${name}/index.json`;
      const proofPath = join(output, proofRelative);
      const custodyPath = join(output, `${name}-custody.json`);
      const tracePath = join(output, "trace.zip");
      write(screenshotPath, png);
      write(tracePath, traceFixture);
      const attempts = [1, 2].map(index => {
        const path = `capture-attempts/${name}/attempt-${index}.png`;
        write(join(output, path), png);
        return { path, sha256: sha(png) };
      });
      writeJSON(proofPath, {
        sourceCommit,
        stable: true,
        requiredConsecutiveIdenticalImages: 2,
        animationFramesBeforeEachImage: 2,
        attempts,
        renderer: {
          readyState: "complete",
          fontStatus: "loaded",
          reducedMotion: true,
          themeTransition: false,
          contentVisibilityOptOut: null,
        },
      });
      writeJSON(metadataPath, {
        schemaVersion: 1,
        featureId: "F042.capture",
        phase,
        project: project.name,
        sourceCommit,
        fixtureHashes,
        url: "http://127.0.0.1:4173/fixtures/reading/",
        viewport: project.viewport,
        scroll: { x: 0, y: 0 },
        theme: project.theme,
        browserVersion: "unit-fixture",
        playwrightVersion: "unit-fixture",
        nodeVersion: "unit-fixture",
        capturedAt: stamp(time + 150),
        screenshot: { name: `${name}.png`, sha256: sha(png), area: "full-page" },
        stabilization: {
          reducedMotion: "reduce",
          animations: "disabled-for-capture",
          fontReady: true,
          captureProof: proofRelative,
        },
        evidenceClass: "original-synthetic-fixture",
      });
      writeJSON(custodyPath, {
        schemaVersion: 1,
        runId: options.runId,
        phase,
        sourceCommit,
        harnessCommit: head,
        originalMetadataPath: relative(root, metadataPath),
        metadataSha256: sha(readFileSync(metadataPath)),
        referenceKind: "synthetic-baseline",
        rights: {
          publication: "public-synthetic-only",
          content: "original-synthetic-fixture",
          assets: "repository-licensed-assets",
          licenseRegister: "THIRD-PARTY-LICENSES.md",
        },
        redaction: {
          applied: false,
          reason: "Original synthetic content; no private records or external reference capture",
        },
        environment: { deviceScaleFactor: 1, locale: "en-US", timezone: "UTC" },
        steps: STEPS.map((id, index) => ({
          id,
          status: "passed",
          completedAt: stamp(time + (index === 6 ? 160 : 20 + index * 10)),
        })),
      });
      return {
        projectName: project.name,
        expectedStatus: "passed",
        status: "expected",
        results: [
          {
            status: "passed",
            retry: 0,
            errors: [],
            startTime: stamp(time + 10),
            duration: 200,
            attachments: [
              { name, contentType: "image/png", path: screenshotPath },
              { name: `${name}-metadata`, contentType: "application/json", path: metadataPath },
              { name: `${name}-capture-proof`, contentType: "application/json", path: proofPath },
              { name: `${name}-custody`, contentType: "application/json", path: custodyPath },
              { name: "trace", contentType: "application/zip", path: tracePath },
            ],
          },
        ],
      };
    });
    writeJSON(join(root, phase, "results.json"), {
      errors: [],
      stats: {
        startTime: stamp(time + 1),
        duration: 500,
        expected: 4,
        skipped: 0,
        unexpected: 0,
        flaky: 0,
      },
      suites: [{ specs: [{ ok: true, tests }] }],
    });
  }
  return root;
}

const reportPath = root => join(root, "reference/results.json");
const capturePath = (root, suffix) =>
  join(root, "reference/tests/desktop-light", `F042.capture-reference${suffix}`);
const firstResult = report => report.suites[0].specs[0].tests[0].results[0];

test("complete three-stage bundle records twelve captures and a reproducible audit chain", t => {
  const root = bundle(t);
  const ledger = compileCaptureBundle(root, finish);
  assert.equal(ledger.status, "EVIDENCE_COMPLETE_REVIEW_PENDING");
  assert.deepEqual(
    ledger.phases.map(phase => phase.sourceCommit),
    [base, base, head]
  );
  assert.equal(ledger.phases.flatMap(phase => phase.captures).length, 12);
  let previousHash = sha(readFileSync(join(root, "plan.json")));
  for (const phase of ledger.phases) {
    const { previousHash: previous, eventHash, ...event } = phase;
    assert.equal(previous, previousHash);
    assert.equal(eventHash, sha(JSON.stringify({ previousHash, event })));
    previousHash = eventHash;
  }
  assert.equal(previousHash, ledger.finalEventHash);
  assert.deepEqual(readJSON(join(root, "ledger.json")), ledger);
});

test("initialization, phase reruns and recompilation refuse to overwrite prior evidence", t => {
  const root = bundle(t);
  const plan = readFileSync(join(root, "plan.json"));
  const marker = readFileSync(join(root, "reference/phase.json"));
  assert.throws(() => initCaptureBundle(root, options), /EEXIST/);
  assert.throws(() => prepareCapturePhase(root, "reference"), /EEXIST/);
  assert(readFileSync(join(root, "plan.json")).equals(plan));
  assert(readFileSync(join(root, "reference/phase.json")).equals(marker));
  compileCaptureBundle(root, finish);
  assert.throws(() => compileCaptureBundle(root, finish), /cannot be overwritten/);
});

const invalid = [
  [
    "global Playwright error",
    root =>
      editJSON(reportPath(root), value => value.errors.push({ message: "worker startup failed" })),
    /Global Playwright errors/,
  ],
  [
    "skipped test",
    root => editJSON(reportPath(root), value => value.stats.skipped++),
    /skipped tests/,
  ],
  [
    "retry",
    root => editJSON(reportPath(root), value => firstResult(value).retry++),
    /first attempt/,
  ],
  [
    "test error",
    root =>
      editJSON(reportPath(root), value =>
        firstResult(value).errors.push({ message: "page error" })
      ),
    /no errors/,
  ],
  [
    "missing project",
    root => editJSON(reportPath(root), value => value.suites[0].specs[0].tests.pop()),
    /One passing test per project/,
  ],
  ["missing phase", root => rmSync(join(root, "before"), { recursive: true }), /ENOENT/],
  ["missing screenshot", root => rmSync(capturePath(root, ".png")), /ENOENT/],
  [
    "missing trace attachment",
    root => editJSON(reportPath(root), value => firstResult(value).attachments.pop()),
    /Exactly one trace/,
  ],
  [
    "PNG bytes changed",
    root => write(capturePath(root, ".png"), Buffer.from("not the captured image")),
    /Screenshot hash differs/,
  ],
  [
    "raw sample bytes changed",
    root =>
      write(
        join(
          root,
          "reference/tests/desktop-light/capture-attempts/F042.capture-reference/attempt-1.png"
        ),
        Buffer.from("not the original sample")
      ),
    /Raw sample hash differs/,
  ],
  [
    "wrong source",
    root =>
      editJSON(capturePath(root, ".json"), value => {
        value.sourceCommit = head;
      }),
    /Capture source differs/,
  ],
  [
    "wrong fixture bytes",
    root =>
      editJSON(capturePath(root, ".json"), value => {
        value.fixtureHashes[FIXTURES[0]] = "f".repeat(64);
      }),
    /Captured fixture bytes differ/,
  ],
  [
    "stale capture",
    root =>
      editJSON(capturePath(root, ".json"), value => {
        value.capturedAt = stamp(1);
      }),
    /Capture is outside/,
  ],
  [
    "wrong viewport",
    root => editJSON(capturePath(root, ".json"), value => value.viewport.width++),
    /deep-equal/,
  ],
  [
    "private evidence",
    root =>
      editJSON(capturePath(root, "-custody.json"), value => {
        value.rights.publication = "private-only";
      }),
    /deep-equal/,
  ],
  [
    "incomplete steps",
    root => editJSON(capturePath(root, "-custody.json"), value => value.steps.pop()),
    /deep-equal/,
  ],
  [
    "path escape",
    root =>
      editJSON(reportPath(root), value => {
        firstResult(value).attachments[0].path = join(root, "../outside.png");
      }),
    /escaped bundle/,
  ],
  [
    "symlink artifact",
    root => {
      const path = capturePath(root, ".png");
      const bytes = readFileSync(path);
      rmSync(path);
      write(join(root, "linked.png"), bytes);
      symlinkSync(join(root, "linked.png"), path);
    },
    /Symlink artifacts/,
  ],
];
for (const [name, mutate, expected] of invalid) {
  test(`reject ${name} without writing an acceptance ledger`, t => {
    const root = bundle(t);
    mutate(root);
    assert.throws(() => compileCaptureBundle(root, finish), expected);
    assert.throws(() => readFileSync(join(root, "ledger.json")), /ENOENT/);
  });
}

test("verify a relocated bundle while keeping its ledger and report bytes", t => {
  const originalRoot = bundle(t);
  const ledger = compileCaptureBundle(originalRoot, finish);
  const relocated = `${originalRoot}-downloaded`;
  renameSync(originalRoot, relocated);
  const ledgerPath = join(relocated, "ledger.json");
  const ledgerBytes = readFileSync(ledgerPath);
  const reportBytes = readFileSync(reportPath(relocated));
  assert.throws(() => verifyCaptureBundle(relocated), /escaped bundle/);
  assert.throws(
    () => verifyCaptureBundle(relocated, { originalRoot: `${originalRoot}-wrong` }),
    /escaped its original phase/
  );
  assert.deepEqual(verifyCaptureBundle(relocated, { originalRoot }), ledger);
  assert.deepEqual(readFileSync(ledgerPath), ledgerBytes);
  assert.deepEqual(readFileSync(reportPath(relocated)), reportBytes);
});

test("verify rejects a relocated attachment from another stage", t => {
  const originalRoot = bundle(t);
  compileCaptureBundle(originalRoot, finish);
  const relocated = `${originalRoot}-downloaded`;
  renameSync(originalRoot, relocated);
  const ledgerPath = join(relocated, "ledger.json");
  const ledgerBytes = readFileSync(ledgerPath);
  editJSON(reportPath(relocated), report => {
    firstResult(report).attachments[0].path = join(
      originalRoot,
      "before/tests/desktop-light/F042.capture-before.png"
    );
  });
  assert.throws(
    () => verifyCaptureBundle(relocated, { originalRoot }),
    /escaped its original phase/
  );
  assert.deepEqual(readFileSync(ledgerPath), ledgerBytes);
});

test("verify rejects a modified recorded ledger even in its original location", t => {
  const root = bundle(t);
  compileCaptureBundle(root, finish);
  editJSON(join(root, "ledger.json"), ledger => {
    ledger.finalEventHash = "0".repeat(64);
  });
  assert.throws(() => verifyCaptureBundle(root), /Recorded ledger differs from replay/);
});

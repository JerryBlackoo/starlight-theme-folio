import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PHASES = ["reference", "before", "after"];
export const PROJECTS = [
  { name: "desktop-light", viewport: { width: 1440, height: 900 }, theme: "gray" },
  { name: "desktop-dark", viewport: { width: 1440, height: 900 }, theme: "dark" },
  { name: "mobile-light", viewport: { width: 390, height: 844 }, theme: "gray" },
  { name: "mobile-dark", viewport: { width: 390, height: 844 }, theme: "dark" },
];
export const STEPS = [
  "source-ready",
  "route-ready",
  "theme-selected",
  "answer-opened-closed",
  "footer-scrolled",
  "capture-origin",
  "stable-capture",
];
export const FIXTURES = [
  "astro.config.mjs",
  "src/content.config.ts",
  "src/content/docs/index.mdx",
  "src/content/docs/fixtures/reading.mdx",
];
const FEATURE = "F042.capture";
const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const serialize = value => `${JSON.stringify(value, null, 2)}\n`;

function timestamp(value) {
  assert.equal(typeof value, "string", "Timestamp must be a string");
  const result = Date.parse(value);
  assert(Number.isFinite(result), "Timestamp must parse");
  assert.equal(new Date(result).toISOString(), value, "Timestamp must use canonical UTC");
  return result;
}

// This checks file custody and PNG/ZIP headers, not visual correctness or trace semantics.
function artifact(root, path) {
  assert.equal(typeof path, "string", "Artifact path is required");
  const absolute = resolve(root, path);
  const rel = relative(root, absolute);
  assert(
    rel && !rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel),
    "Artifact escaped bundle"
  );
  let cursor = root;
  for (const component of rel.split(sep)) {
    cursor = join(cursor, component);
    assert(!lstatSync(cursor).isSymbolicLink(), "Symlink artifacts are not accepted");
  }
  assert(lstatSync(absolute).isFile(), "Artifact must be a file");
  const bytes = readFileSync(absolute);
  assert(bytes.length > 0, "Artifact must not be empty");
  return { path: rel.split(sep).join("/"), bytes: bytes.length, sha256: hash(bytes), data: bytes };
}

const record = ({ path, bytes, sha256 }) => ({ path, bytes, sha256 });
const json = file => JSON.parse(file.data.toString("utf8"));

function png(file, viewport) {
  assert(file.data.subarray(0, 8).equals(PNG), "PNG signature is required");
  assert.equal(file.data.toString("ascii", 12, 16), "IHDR", "PNG dimensions are required");
  assert.equal(
    file.data.readUInt32BE(16),
    viewport.width,
    "PNG width must match viewport at DPR 1"
  );
  assert(
    file.data.readUInt32BE(20) >= viewport.height,
    "Full-page PNG must include viewport height"
  );
}

function fixtureHashes(value) {
  assert.deepEqual(Object.keys(value).sort(), [...FIXTURES].sort());
  assert(
    Object.values(value).every(digest => HASH.test(digest)),
    "Fixture hashes are required"
  );
  return value;
}

export function initCaptureBundle(
  root,
  {
    runId,
    baselineCommit,
    candidateCommit,
    baselineFixtureHashes,
    candidateFixtureHashes,
    now = new Date(),
  }
) {
  assert(/^[A-Za-z0-9_-]{1,100}$/.test(runId), "Run ID is required");
  assert(SHA.test(baselineCommit) && SHA.test(candidateCommit), "Full source commits are required");
  fixtureHashes(baselineFixtureHashes);
  fixtureHashes(candidateFixtureHashes);
  // An existing root is never cleaned or reused, including a failed prior attempt.
  mkdirSync(resolve(root));
  const plan = {
    schemaVersion: 1,
    featureId: FEATURE,
    runId,
    createdAt: now.toISOString(),
    evidenceClass: "original-synthetic-fixture",
    referenceKind: "synthetic-baseline",
    harnessCommit: candidateCommit,
    phases: PHASES.map(phase => ({
      phase,
      sourceCommit: phase === "after" ? candidateCommit : baselineCommit,
      fixtureHashes: phase === "after" ? candidateFixtureHashes : baselineFixtureHashes,
    })),
    projects: PROJECTS,
    requiredSteps: STEPS,
    acceptance:
      "Pending independent image and assertion review; F001/F003/F043/F044 remain separate",
  };
  writeFileSync(join(root, "plan.json"), serialize(plan), { flag: "wx" });
  return plan;
}

export function prepareCapturePhase(directory, phase, { now = new Date() } = {}) {
  assert(PHASES.includes(phase), "Unknown capture phase");
  const root = resolve(directory);
  const plan = json(artifact(root, "plan.json"));
  const specification = plan.phases.find(value => value.phase === phase);
  const marker = {
    schemaVersion: 1,
    runId: plan.runId,
    phase,
    sourceCommit: specification.sourceCommit,
    startedAt: now.toISOString(),
  };
  mkdirSync(join(root, phase));
  writeFileSync(join(root, phase, "phase.json"), serialize(marker), { flag: "wx" });
  return { plan, marker };
}

function testsIn(suites) {
  return suites.flatMap(suite => [
    ...(suite.specs ?? []).flatMap(spec => {
      assert.equal(spec.ok, true, "Every specification must pass");
      return spec.tests;
    }),
    ...testsIn(suite.suites ?? []),
  ]);
}

function attachment(root, result, name, contentType, phase, originalRoot) {
  const matches = result.attachments.filter(value => value.name === name);
  assert.equal(matches.length, 1, `Exactly one ${name} attachment is required`);
  assert.equal(matches[0].contentType, contentType, "Attachment content type must match");
  const path = matches[0].path;
  if (originalRoot && typeof path === "string" && posix.isAbsolute(path)) {
    const relativePath = posix.relative(originalRoot, path);
    assert(relativePath.startsWith(`${phase}/`), "Attachment escaped its original phase");
    return artifact(root, relativePath);
  }
  return artifact(root, path);
}

function validateCapture(root, test, phase, plan, lowerTime, upperTime, originalRoot) {
  const project = PROJECTS.find(value => value.name === test.projectName);
  assert(project, "Unknown project");
  assert.equal(test.status, "expected", "Unexpected test outcome");
  assert.equal(test.expectedStatus, "passed", "Expected failures are not acceptance evidence");
  assert.equal(test.results.length, 1, "Retries are not accepted");
  const result = test.results[0];
  assert.equal(result.status, "passed", "Capture test must pass");
  assert.equal(result.retry, 0, "Capture must be a first attempt");
  assert.deepEqual(result.errors, [], "Capture must have no errors");
  assert(!result.error, "Capture must have no singular error");
  const started = timestamp(result.startTime);
  assert(started >= lowerTime && started <= upperTime, "Test is outside this run");
  const sourceCommit = plan.phases.find(value => value.phase === phase).sourceCommit;
  const name = `${FEATURE}-${phase}`;
  const screenshot = attachment(root, result, name, "image/png", phase, originalRoot);
  const metadataFile = attachment(
    root,
    result,
    `${name}-metadata`,
    "application/json",
    phase,
    originalRoot
  );
  const proofFile = attachment(
    root,
    result,
    `${name}-capture-proof`,
    "application/json",
    phase,
    originalRoot
  );
  const custodyFile = attachment(
    root,
    result,
    `${name}-custody`,
    "application/json",
    phase,
    originalRoot
  );
  const trace = attachment(root, result, "trace", "application/zip", phase, originalRoot);
  assert(
    trace.data.length > 30 && trace.data.subarray(0, 4).equals(Buffer.from("PK\u0003\u0004")),
    "Trace ZIP header is required"
  );
  const metadata = json(metadataFile);
  const proof = json(proofFile);
  const custody = json(custodyFile);
  assert.equal(metadata.schemaVersion, 1);
  assert.equal(metadata.featureId, FEATURE);
  assert.equal(metadata.phase, phase);
  assert.equal(metadata.project, project.name);
  assert.equal(metadata.sourceCommit, sourceCommit, "Capture source differs from plan");
  assert.equal(metadata.evidenceClass, "original-synthetic-fixture");
  assert.equal(metadata.url, "http://127.0.0.1:4173/fixtures/reading/");
  assert.deepEqual(metadata.viewport, project.viewport);
  assert.deepEqual(metadata.scroll, { x: 0, y: 0 });
  assert.equal(metadata.theme, project.theme);
  for (const key of ["browserVersion", "playwrightVersion", "nodeVersion"]) {
    assert.equal(typeof metadata[key], "string", `${key} is required`);
    assert(metadata[key].length > 0, `${key} must not be empty`);
  }
  assert.deepEqual(
    metadata.fixtureHashes,
    plan.phases.find(value => value.phase === phase).fixtureHashes,
    "Captured fixture bytes differ from the committed plan"
  );
  const captured = timestamp(metadata.capturedAt);
  assert(captured >= started && captured <= upperTime, "Capture is outside this test/run");
  assert.equal(metadata.screenshot.name, `${name}.png`);
  assert.equal(metadata.screenshot.sha256, screenshot.sha256, "Screenshot hash differs from bytes");
  assert.equal(metadata.screenshot.area, "full-page");
  png(screenshot, project.viewport);

  assert.equal(custody.schemaVersion, 1);
  assert.equal(custody.runId, plan.runId, "Custody belongs to another run");
  assert.equal(custody.phase, phase);
  assert.equal(custody.sourceCommit, sourceCommit);
  assert.equal(custody.harnessCommit, plan.harnessCommit);
  assert.equal(
    custody.metadataSha256,
    metadataFile.sha256,
    "Custody must bind the actual metadata"
  );
  assert.equal(custody.referenceKind, "synthetic-baseline");
  assert.deepEqual(custody.rights, {
    publication: "public-synthetic-only",
    content: "original-synthetic-fixture",
    assets: "repository-licensed-assets",
    licenseRegister: "THIRD-PARTY-LICENSES.md",
  });
  assert.deepEqual(custody.redaction, {
    applied: false,
    reason: "Original synthetic content; no private records or external reference capture",
  });
  assert.deepEqual(custody.environment, { deviceScaleFactor: 1, locale: "en-US", timezone: "UTC" });
  assert.deepEqual(
    custody.steps.map(step => step.id),
    STEPS
  );
  let stepTime = started;
  for (const step of custody.steps) {
    assert.equal(step.status, "passed");
    const time = timestamp(step.completedAt);
    assert(time >= stepTime && time <= upperTime, "Steps must be ordered within this run");
    stepTime = time;
  }
  assert(stepTime >= captured, "Capture completion must follow its image");

  assert.equal(proof.sourceCommit, sourceCommit);
  assert.equal(proof.stable, true);
  assert.equal(proof.requiredConsecutiveIdenticalImages, 2);
  assert.equal(proof.animationFramesBeforeEachImage, 2);
  assert(proof.attempts.length >= 2 && proof.attempts.length <= 6);
  assert.equal(proof.renderer.readyState, "complete");
  assert.equal(proof.renderer.fontStatus, "loaded");
  assert.equal(proof.renderer.reducedMotion, true);
  assert.equal(proof.renderer.themeTransition, false);
  // Attachments are Playwright copies; locate the originals via the declared per-test output path.
  const testRoot = dirname(resolve(root, custody.originalMetadataPath));
  assert.equal(artifact(root, custody.originalMetadataPath).sha256, metadataFile.sha256);
  const original = artifact(root, join(testRoot, metadata.screenshot.name));
  assert.equal(original.sha256, screenshot.sha256, "Attached PNG must equal the original");
  const originalProof = artifact(root, join(testRoot, metadata.stabilization.captureProof));
  assert.equal(originalProof.sha256, proofFile.sha256, "Attached proof must equal the original");
  assert.deepEqual(metadata.stabilization, {
    reducedMotion: "reduce",
    animations: "disabled-for-capture",
    fontReady: true,
    captureProof: `capture-attempts/${name}/index.json`,
  });
  const samples = proof.attempts.map((sample, index) => {
    assert.equal(sample.path, `capture-attempts/${name}/attempt-${index + 1}.png`);
    const file = artifact(root, join(testRoot, sample.path));
    assert.equal(sample.sha256, file.sha256, "Raw sample hash differs from bytes");
    png(file, project.viewport);
    return record(file);
  });
  assert.equal(
    samples.at(-1).sha256,
    samples.at(-2).sha256,
    "Last two raw samples must be identical"
  );
  assert.equal(
    samples.at(-1).sha256,
    screenshot.sha256,
    "Canonical PNG must equal the final raw sample"
  );
  return {
    project: project.name,
    sourceCommit,
    capturedAt: metadata.capturedAt,
    viewport: metadata.viewport,
    theme: metadata.theme,
    fixtureHashes: metadata.fixtureHashes,
    environment: {
      ...custody.environment,
      browserVersion: metadata.browserVersion,
      playwrightVersion: metadata.playwrightVersion,
      nodeVersion: metadata.nodeVersion,
    },
    screenshot: record(screenshot),
    metadata: record(metadataFile),
    custody: record(custodyFile),
    captureProof: record(proofFile),
    trace: record(trace),
    samples,
  };
}

function buildCaptureLedger(directory, now, originalRoot) {
  const root = resolve(directory);
  assert.equal(realpathSync(root), root, "Bundle root must not be a symlink");
  const planFile = artifact(root, "plan.json");
  const plan = json(planFile);
  assert.equal(plan.schemaVersion, 1);
  assert.equal(plan.featureId, FEATURE);
  assert.equal(plan.evidenceClass, "original-synthetic-fixture");
  assert.equal(plan.referenceKind, "synthetic-baseline");
  assert(SHA.test(plan.harnessCommit));
  assert.deepEqual(plan.projects, PROJECTS);
  assert.deepEqual(plan.requiredSteps, STEPS);
  assert.deepEqual(
    plan.phases.map(value => value.phase),
    PHASES
  );
  assert(plan.phases.every(value => SHA.test(value.sourceCommit)));
  for (const phase of plan.phases) fixtureHashes(phase.fixtureHashes);
  assert.equal(
    plan.phases[0].sourceCommit,
    plan.phases[1].sourceCommit,
    "Reference and before use the same baseline"
  );
  assert.deepEqual(plan.phases[0].fixtureHashes, plan.phases[1].fixtureHashes);
  assert.equal(plan.phases[2].sourceCommit, plan.harnessCommit, "After must use the candidate");
  let previousEnd = timestamp(plan.createdAt);
  const upperTime = timestamp(now.toISOString());
  assert(upperTime >= previousEnd);
  let previousHash = planFile.sha256;
  const phases = PHASES.map(phase => {
    const markerFile = artifact(root, `${phase}/phase.json`);
    const marker = json(markerFile);
    assert.equal(marker.schemaVersion, 1);
    assert.equal(marker.runId, plan.runId);
    assert.equal(marker.phase, phase);
    assert.equal(
      marker.sourceCommit,
      plan.phases.find(value => value.phase === phase).sourceCommit
    );
    const prepared = timestamp(marker.startedAt);
    assert(
      prepared >= previousEnd && prepared <= upperTime,
      "Phase must be prepared after the prior phase"
    );
    const reportFile = artifact(root, `${phase}/results.json`);
    const report = json(reportFile);
    assert.deepEqual(report.errors, [], "Global Playwright errors reject the bundle");
    const { stats } = report;
    assert.equal(stats.expected, PROJECTS.length);
    for (const key of ["skipped", "unexpected", "flaky"])
      assert.equal(stats[key], 0, `${key} tests reject the bundle`);
    const start = timestamp(stats.startTime);
    assert(Number.isFinite(stats.duration) && stats.duration >= 0);
    const end = start + stats.duration;
    assert(start >= prepared && end <= upperTime, "Phases must be fresh and sequential");
    const tests = testsIn(report.suites);
    assert.deepEqual(
      tests.map(test => test.projectName).sort(),
      PROJECTS.map(project => project.name).sort(),
      "One passing test per project is required"
    );
    const captures = tests.map(test =>
      validateCapture(root, test, phase, plan, start, Math.ceil(end), originalRoot)
    );
    const event = {
      phase,
      sourceCommit: plan.phases.find(value => value.phase === phase).sourceCommit,
      marker: record(markerFile),
      report: record(reportFile),
      captures,
    };
    const eventHash = hash(JSON.stringify({ previousHash, event }));
    const chained = { previousHash, eventHash, ...event };
    previousHash = eventHash;
    previousEnd = end;
    return chained;
  });
  const ledger = {
    schemaVersion: 1,
    featureId: FEATURE,
    runId: plan.runId,
    compiledAt: now.toISOString(),
    plan: record(planFile),
    phases,
    finalEventHash: previousHash,
    status: "EVIDENCE_COMPLETE_REVIEW_PENDING",
    limitations: [
      "Synthetic reference only; real reference access, rights and captures remain F001/F003 prerequisites",
      "Headers and hashes do not establish nonblank or visually correct images; independent original-image review is required",
      "This ledger is an integrity inventory, not a signature or reviewer approval",
      "No visual diff threshold, F043 failure injection or F044 merge approval is provided",
    ],
  };
  return ledger;
}

export function compileCaptureBundle(directory, { now = new Date() } = {}) {
  assert(!existsSync(join(directory, "ledger.json")), "A ledger cannot be overwritten");
  const ledger = buildCaptureLedger(directory, now);
  writeFileSync(join(directory, "ledger.json"), serialize(ledger), { flag: "wx" });
  return ledger;
}

export function verifyCaptureBundle(directory, { originalRoot } = {}) {
  if (originalRoot !== undefined) {
    assert(
      typeof originalRoot === "string" && posix.isAbsolute(originalRoot),
      "Original runner directory must be absolute"
    );
  }
  const root = resolve(directory);
  assert.equal(realpathSync(root), root, "Bundle root must not be a symlink");
  const recordedFile = artifact(root, "ledger.json");
  const recorded = json(recordedFile);
  const rebuilt = buildCaptureLedger(root, new Date(timestamp(recorded.compiledAt)), originalRoot);
  assert(
    recordedFile.data.equals(Buffer.from(serialize(rebuilt))),
    "Recorded ledger differs from replay"
  );
  return rebuilt;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [
    command,
    root,
    runId,
    baselineCommit,
    candidateCommit,
    baselineDirectory,
    candidateDirectory,
  ] = process.argv.slice(2);
  assert(
    root,
    "Usage: visual-capture-bundle.mjs init ROOT RUN_ID BASE_SHA HEAD_SHA BASE_DIR HEAD_DIR | run-phase ROOT PHASE SOURCE_DIR | compile ROOT | verify ROOT [ORIGINAL_ROOT]"
  );
  if (command === "init") {
    assert(baselineDirectory && candidateDirectory, "Both source checkouts are required");
    assert(
      SHA.test(baselineCommit) && SHA.test(candidateCommit),
      "Full source commits are required"
    );
    const committedHashes = (cwd, commit) =>
      Object.fromEntries(
        FIXTURES.map(path => [
          path,
          hash(execFileSync("git", ["show", `${commit}:${path}`], { cwd })),
        ])
      );
    initCaptureBundle(root, {
      runId,
      baselineCommit,
      candidateCommit,
      baselineFixtureHashes: committedHashes(baselineDirectory, baselineCommit),
      candidateFixtureHashes: committedHashes(candidateDirectory, candidateCommit),
    });
  } else if (command === "run-phase") {
    const phase = runId;
    const sourceDirectory = baselineCommit;
    assert(sourceDirectory, "The phase source checkout is required");
    const { plan, marker } = prepareCapturePhase(root, phase);
    const harness = fileURLToPath(new URL("..", import.meta.url));
    execFileSync(
      process.execPath,
      [
        join(harness, "node_modules/@playwright/test/cli.js"),
        "test",
        "--config",
        join(harness, "playwright.visual.config.ts"),
      ],
      {
        cwd: resolve(sourceDirectory),
        stdio: "inherit",
        env: {
          ...process.env,
          FOLIO_VISUAL_ROOT: resolve(root),
          FOLIO_CAPTURE_PHASE: phase,
          FOLIO_VISUAL_RUN_ID: plan.runId,
          FOLIO_EXPECTED_SOURCE_COMMIT: marker.sourceCommit,
          FOLIO_HARNESS_COMMIT: plan.harnessCommit,
        },
      }
    );
  } else if (command === "compile") compileCaptureBundle(root);
  else if (command === "verify") verifyCaptureBundle(root, { originalRoot: runId });
  else throw new Error(`Unknown command: ${command}`);
  console.log(`F042 ${command}: ${resolve(root)}`);
}

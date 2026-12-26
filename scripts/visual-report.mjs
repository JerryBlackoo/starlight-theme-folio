import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PHASES,
  PROJECTS,
  FIXTURES,
  initCaptureBundle,
  prepareCapturePhase,
  compileCaptureBundle,
} from "./visual-capture-bundle.mjs";

export const SCENARIOS = ["reference", "before", "layout-defect", "interaction-defect", "after"];
export const POLICY = Object.freeze({
  channelTolerance: 0,
  allowedChangedPixels: 0,
  masks: [],
  crops: [],
  resize: false,
});
export const LAYOUT_STYLE = ".sl-markdown-content { padding-top: 36px !important; }";
const HASH = /^[0-9a-f]{64}$/;
const SHA = /^[0-9a-f]{40}$/;
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const text = value => `${JSON.stringify(value, null, 2)}\n`;
const record = file => ({ path: file.path, bytes: file.bytes, sha256: file.sha256 });
const clean = phase => PHASES.includes(phase);
const phasePath = phase => `${clean(phase) ? "clean" : "probes"}/${phase}`;
const json = file => JSON.parse(file.data.toString("utf8"));

export function evidenceFile(directory, path) {
  const root = resolve(directory);
  assert.equal(realpathSync(root), root, "Evidence root must be real");
  assert.equal(typeof path, "string");
  const absolute = resolve(root, path),
    rel = relative(root, absolute);
  assert(
    rel && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel),
    "Evidence path escaped root"
  );
  let cursor = root;
  for (const part of rel.split(sep)) {
    cursor = join(cursor, part);
    assert(!lstatSync(cursor).isSymbolicLink(), "Symlink evidence rejected");
  }
  assert(lstatSync(absolute).isFile(), "Evidence must be a regular file");
  const data = readFileSync(absolute);
  assert(data.length, "Empty evidence rejected");
  return { path: rel.split(sep).join("/"), bytes: data.length, sha256: hash(data), data };
}

function put(root, path, value) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, typeof value === "string" || Buffer.isBuffer(value) ? value : text(value), {
    flag: "wx",
  });
  return record(evidenceFile(root, path));
}

export function pixelDifference({ left, right, width, height }) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    left.length !== width * height * 4 ||
    right.length !== left.length
  )
    throw new Error("Invalid RGBA dimensions");
  let changedPixels = 0,
    minX = width,
    minY = height,
    maxX = -1,
    maxY = -1;
  const pixels = new Uint8ClampedArray(left.length);
  for (let n = 0; n < left.length; n += 4) {
    const changed =
      left[n] !== right[n] ||
      left[n + 1] !== right[n + 1] ||
      left[n + 2] !== right[n + 2] ||
      left[n + 3] !== right[n + 3];
    const x = (n / 4) % width,
      y = Math.floor(n / 4 / width);
    if (changed) {
      changedPixels++;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      pixels.set([220, 30, 60, 255], n);
    } else {
      const gray = Math.round((left[n] + left[n + 1] + left[n + 2]) / 3);
      pixels.set([gray, gray, gray, left[n + 3]], n);
    }
  }
  return {
    changedPixels,
    totalPixels: width * height,
    changedRatio: changedPixels / (width * height),
    bounds: changedPixels
      ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
      : null,
    pixels,
  };
}

export function comparable(left, right) {
  const fields = [
    "fixtureHashes",
    "viewport",
    "theme",
    "environment",
    "fontAssets",
    "loadedFonts",
    "fontResources",
  ];
  const differences = fields.filter(
    key =>
      left[key] == null ||
      right[key] == null ||
      JSON.stringify(left[key]) !== JSON.stringify(right[key])
  );
  return { pixels: differences.length === 0, differences };
}

export function classifyComparison({
  compatible,
  changedPixels,
  dimensionChanged,
  leftStatus,
  rightStatus,
}) {
  assert.equal(typeof compatible, "boolean", "Comparability must be a boolean");
  if (compatible) {
    assert(
      Number.isSafeInteger(changedPixels) && changedPixels >= 0,
      "Changed pixels must be a nonnegative safe integer"
    );
    assert.equal(typeof dimensionChanged, "boolean", "Dimension change must be a boolean");
  }
  const reasons = [];
  if (leftStatus !== "passed" || rightStatus !== "passed") reasons.push("browser-assertion-failed");
  if (!compatible) reasons.push("pixel-inputs-incomparable");
  else if (changedPixels > POLICY.allowedChangedPixels || dimensionChanged)
    reasons.push("pixel-difference");
  return { status: reasons.length ? "FAIL" : "PASS", reasons };
}

export function validateCaptureInterval({
  preparedAt,
  resultStartedAt,
  operationStartedAt,
  capturedAt,
  operationCompletedAt,
  runnerCompletedAt,
}) {
  const interval = {
    preparedAt,
    resultStartedAt,
    operationStartedAt,
    capturedAt,
    operationCompletedAt,
    runnerCompletedAt,
  };
  let previous = -Infinity;
  for (const [name, value] of Object.entries(interval)) {
    assert.equal(typeof value, "string", `${name} must be an actual UTC timestamp`);
    const time = Date.parse(value);
    assert(
      Number.isFinite(time) && new Date(time).toISOString() === value,
      `${name} must be canonical UTC`
    );
    assert(time >= previous, `Capture lifecycle is out of order at ${name}`);
    previous = time;
  }
  return interval;
}

function testsIn(suites) {
  return suites.flatMap(suite => [
    ...(suite.specs ?? []).flatMap(spec => spec.tests),
    ...testsIn(suite.suites ?? []),
  ]);
}

export function validateRun(report, phase) {
  assert(SCENARIOS.includes(phase));
  assert.deepEqual(report.errors, [], "Global browser errors reject any scenario");
  const fault = phase === "interaction-defect";
  assert.equal(report.stats.expected, fault ? 0 : 4);
  assert.equal(report.stats.unexpected, fault ? 4 : 0);
  assert.equal(report.stats.skipped, 0);
  assert.equal(report.stats.flaky, 0);
  const tests = testsIn(report.suites);
  assert.deepEqual(tests.map(t => t.projectName).sort(), PROJECTS.map(p => p.name).sort());
  for (const test of tests) {
    assert.equal(test.expectedStatus, "passed", "Expected-failure annotations are forbidden");
    assert.equal(test.status, fault ? "unexpected" : "expected");
    assert.equal(test.results.length, 1, "Retries are forbidden");
    const result = test.results[0];
    assert.equal(result.retry, 0);
    assert.equal(result.status, fault ? "failed" : "passed");
    if (fault) {
      assert.equal(result.errors.length, 1, "Only the intentional answer assertion may fail");
      assert.match(result.errors[0].message, /toBeVisible/);
      assert.match(result.errors[0].message, /The sum is five\./);
    } else {
      assert.deepEqual(result.errors, []);
      assert(!result.error);
    }
  }
  return tests;
}

function attach(root, result, name, type) {
  const values = result.attachments.filter(a => a.name === name);
  assert.equal(values.length, 1, `Exactly one ${name} attachment required`);
  assert.equal(values[0].contentType, type);
  return evidenceFile(root, values[0].path);
}

function frame(root, phase, test, plan) {
  const result = test.results[0],
    project = PROJECTS.find(p => p.name === test.projectName);
  const name = `F042.capture-${phase}`;
  const screenshot = attach(root, result, name, "image/png");
  const metaFile = attach(root, result, `${name}-metadata`, "application/json");
  const proofFile = attach(root, result, `${name}-capture-proof`, "application/json");
  const analysisFile = attach(root, result, `F043.analysis-${phase}`, "application/json");
  const trace = attach(root, result, "trace", "application/zip");
  const meta = json(metaFile),
    proof = json(proofFile),
    analysis = json(analysisFile);
  const source = clean(phase) && phase !== "after" ? plan.baselineCommit : plan.candidateCommit;
  const inputs =
    clean(phase) && phase !== "after" ? plan.baselineFixtureHashes : plan.candidateFixtureHashes;
  assert.equal(meta.phase, phase);
  assert.equal(meta.project, project.name);
  assert.equal(meta.sourceCommit, source);
  assert.deepEqual(meta.fixtureHashes, inputs);
  assert.deepEqual(meta.viewport, project.viewport);
  assert.equal(meta.theme, project.theme);
  assert.deepEqual(meta.scroll, { x: 0, y: 0 });
  assert.equal(meta.url, "http://127.0.0.1:4173/fixtures/reading/");
  assert.equal(meta.evidenceClass, "original-synthetic-fixture");
  assert.equal(meta.screenshot.area, "full-page");
  assert.equal(meta.screenshot.sha256, screenshot.sha256);
  assert.equal(analysis.runId, plan.runId);
  assert.equal(analysis.phase, phase);
  assert.equal(analysis.schemaVersion, 1);
  assert.deepEqual(analysis.featureIds, ["F043.layout", "F043.interaction"]);
  assert.equal(analysis.sourceCommit, source);
  assert.equal(analysis.harnessCommit, plan.candidateCommit);
  assert.equal(analysis.metadataSha256, metaFile.sha256);
  assert.equal(evidenceFile(root, analysis.originalMetadataPath).sha256, metaFile.sha256);
  const originalRoot = dirname(resolve(root, analysis.originalMetadataPath));
  assert.equal(
    evidenceFile(root, join(originalRoot, meta.screenshot.name)).sha256,
    screenshot.sha256
  );
  assert.equal(
    evidenceFile(root, join(originalRoot, meta.stabilization.captureProof)).sha256,
    proofFile.sha256
  );
  assert.equal(analysis.testStatus, result.status);
  assert.equal(
    analysis.contentAssertions,
    phase === "interaction-defect" ? "answer-visibility-failed" : "passed"
  );
  assert.deepEqual(analysis.rights, {
    publication: "public-synthetic-only",
    content: "original-synthetic-fixture",
    assets: "repository-licensed-assets",
  });
  if (phase === "layout-defect") {
    assert.equal(analysis.injection.kind, phase);
    assert.equal(analysis.injection.style, LAYOUT_STYLE);
    assert.equal(analysis.tokens.prosePaddingTop, "36px");
  } else if (phase === "interaction-defect") {
    assert.equal(analysis.injection.kind, phase);
    assert.equal(analysis.injection.blockedClicks, 1);
    assert.equal(analysis.answerOpen, false);
  } else assert.equal(analysis.injection, null);
  assert.equal(proof.sourceCommit, source);
  assert.equal(proof.stable, true);
  assert.equal(proof.requiredConsecutiveIdenticalImages, 2);
  assert.equal(proof.animationFramesBeforeEachImage, 2);
  assert.equal(proof.renderer.readyState, "complete");
  assert.equal(proof.renderer.fontStatus, "loaded");
  assert.equal(proof.renderer.themeTransition, false);
  assert.equal(proof.renderer.reducedMotion, true);
  assert(proof.attempts.length >= 2 && proof.attempts.length <= 6);
  const samples = proof.attempts.map((sample, index) => {
    assert.equal(sample.path, `capture-attempts/${name}/attempt-${index + 1}.png`);
    const file = evidenceFile(root, join(originalRoot, sample.path));
    assert.equal(file.sha256, sample.sha256);
    return record(file);
  });
  assert.equal(samples.at(-1).sha256, samples.at(-2).sha256);
  assert.equal(samples.at(-1).sha256, screenshot.sha256);
  assert(trace.data.subarray(0, 4).equals(Buffer.from("PK\u0003\u0004")) && trace.bytes > 30);
  assert.equal(analysis.environment.deviceScaleFactor, 1);
  assert.equal(analysis.environment.locale, "en-US");
  assert.equal(analysis.environment.timezone, "UTC");
  assert(HASH.test(analysis.environment.osReleaseSha256));
  assert(Array.isArray(analysis.loadedFonts) && Array.isArray(analysis.fontResources));
  for (const font of analysis.fontResources) {
    assert(HASH.test(font.sha256));
    assert(Number.isInteger(font.bytes) && font.bytes > 0);
  }
  // Playwright duration sums timeout slots; it is not a wall-clock end time.
  // Bind explicit operation timestamps to the real phase/runner boundaries.
  const marker = json(evidenceFile(root, `${phasePath(phase)}/phase.json`));
  const runner = json(evidenceFile(root, `${phasePath(phase)}/runner.json`));
  const interval = validateCaptureInterval({
    preparedAt: marker.startedAt,
    resultStartedAt: result.startTime,
    operationStartedAt: analysis.operationStartedAt,
    capturedAt: meta.capturedAt,
    operationCompletedAt: analysis.operationCompletedAt,
    runnerCompletedAt: runner.completedAt,
  });
  return {
    phase,
    project: project.name,
    sourceCommit: source,
    capturedAt: meta.capturedAt,
    interval,
    testStatus: result.status,
    assertionErrors: result.errors.map(e => e.message),
    fixtureHashes: meta.fixtureHashes,
    viewport: meta.viewport,
    theme: meta.theme,
    environment: {
      ...analysis.environment,
      browserVersion: meta.browserVersion,
      playwrightVersion: meta.playwrightVersion,
      nodeVersion: meta.nodeVersion,
    },
    fontAssets: clean(phase) && phase !== "after" ? plan.baselineFonts : plan.candidateFonts,
    loadedFonts: analysis.loadedFonts,
    fontResources: analysis.fontResources,
    geometry: analysis.geometry,
    tokens: analysis.tokens,
    injection: analysis.injection,
    screenshot: record(screenshot),
    metadata: record(metaFile),
    analysis: record(analysisFile),
    trace: record(trace),
    proof: record(proofFile),
    samples,
  };
}

function readStage(root, phase) {
  const plan = json(evidenceFile(root, "plan.json"));
  const reportFile = evidenceFile(root, `${phasePath(phase)}/results.json`);
  return {
    report: record(reportFile),
    captures: validateRun(json(reportFile), phase).map(t => frame(root, phase, t, plan)),
  };
}

async function decodeDifference(page, left, right) {
  await page.addScriptTag({
    content: `globalThis.folioPixelDifference = ${pixelDifference.toString()};`,
  });
  return page.evaluate(
    async ({ a, b }) => {
      const load = source =>
        new Promise((resolveImage, reject) => {
          const image = new Image();
          image.onload = () => resolveImage(image);
          image.onerror = () => reject(new Error("PNG decoding failed"));
          image.src = source;
        });
      const [first, second] = await Promise.all([load(a), load(b)]);
      const width = Math.max(first.width, second.width),
        height = Math.max(first.height, second.height);
      if (width * height > 20_000_000) throw new Error("Image exceeds report budget");
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(first, 0, 0);
      const leftPixels = context.getImageData(0, 0, width, height).data;
      context.clearRect(0, 0, width, height);
      context.drawImage(second, 0, 0);
      const rightPixels = context.getImageData(0, 0, width, height).data;
      const result = globalThis.folioPixelDifference({
        left: leftPixels,
        right: rightPixels,
        width,
        height,
      });
      context.putImageData(new ImageData(result.pixels, width, height), 0, 0);
      const { pixels: _pixels, ...summary } = result;
      return {
        ...summary,
        dimensions: {
          left: { width: first.width, height: first.height },
          right: { width: second.width, height: second.height },
        },
        dimensionChanged: first.width !== second.width || first.height !== second.height,
        differencePng: canvas.toDataURL("image/png").split(",")[1],
      };
    },
    {
      a: `data:image/png;base64,${left.toString("base64")}`,
      b: `data:image/png;base64,${right.toString("base64")}`,
    }
  );
}

function structuralDifferences(left, right) {
  // Content-dependent heights/vertical footer positions are deliberately not compared across prose.
  const geometry = ["header", "main"].flatMap(name =>
    ["x", "width"]
      .filter(key => left.geometry[name][key] !== right.geometry[name][key])
      .map(key => `${name}.${key}`)
  );
  const tokens = Object.keys(left.tokens).filter(key => left.tokens[key] !== right.tokens[key]);
  return { geometry, tokens, status: "REQUIRES_INDEPENDENT_STRUCTURAL_REVIEW" };
}

async function compareStages(root, leftPhase, rightPhase, name) {
  const left = readStage(root, leftPhase),
    right = readStage(root, rightPhase);
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const comparisons = [];
  try {
    for (const project of PROJECTS) {
      const a = left.captures.find(c => c.project === project.name),
        b = right.captures.find(c => c.project === project.name);
      const compatibility = comparable(a, b);
      let pixels = null;
      if (compatibility.pixels) {
        const { differencePng, ...summary } = await decodeDifference(
          page,
          evidenceFile(root, a.screenshot.path).data,
          evidenceFile(root, b.screenshot.path).data
        );
        pixels = {
          ...summary,
          differenceImage: put(
            root,
            `reports/${name}/${project.name}-difference.png`,
            Buffer.from(differencePng, "base64")
          ),
        };
      }
      comparisons.push({
        project: project.name,
        left: a,
        right: b,
        compatibility,
        structural: structuralDifferences(a, b),
        pixels,
        ...classifyComparison({
          compatible: compatibility.pixels,
          changedPixels: pixels?.changedPixels,
          dimensionChanged: pixels?.dimensionChanged,
          leftStatus: a.testStatus,
          rightStatus: b.testStatus,
        }),
      });
    }
  } finally {
    await browser.close();
  }
  const report = {
    schemaVersion: 1,
    name,
    createdAt: new Date().toISOString(),
    policy: POLICY,
    leftReport: left.report,
    rightReport: right.report,
    comparisons,
    status: comparisons.every(c => c.status === "PASS") ? "PASS" : "FAIL",
    acceptance:
      "Synthetic diagnostic report only; independent original-image review and F001/F003/F044 remain required",
  };
  put(root, `reports/${name}.json`, report);
  return report;
}

export function requireDetected(report, phase) {
  assert(["layout-defect", "interaction-defect"].includes(phase));
  assert.equal(report.status, "FAIL", "An intentional defect must actually fail the comparator");
  assert.deepEqual(report.comparisons.map(c => c.project).sort(), PROJECTS.map(p => p.name).sort());
  for (const row of report.comparisons) {
    assert.equal(
      row.compatibility.pixels,
      true,
      "Incomparable inputs do not demonstrate defect detection"
    );
    assert.equal(row.status, "FAIL");
    if (phase === "layout-defect") {
      assert.deepEqual(row.reasons, ["pixel-difference"]);
      assert(row.pixels.changedPixels > 0);
      assert(row.pixels.bounds);
    } else {
      assert(row.reasons.includes("browser-assertion-failed"));
      assert.equal(row.right.testStatus, "failed");
      assert.equal(row.right.injection.blockedClicks, 1);
    }
  }
}

function committedInputs(cwd, commit) {
  assert(SHA.test(commit));
  const paths = execFileSync("git", ["ls-tree", "-r", "--name-only", commit], {
    cwd,
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .filter(p => p.endsWith(".woff2"));
  assert(paths.length, "Committed font assets are required");
  const hashes = list =>
    Object.fromEntries(
      list.map(p => [p, hash(execFileSync("git", ["show", `${commit}:${p}`], { cwd }))])
    );
  return { fixtures: hashes(FIXTURES), fonts: hashes(paths.sort()) };
}

function initialize(root, runId, baselineCommit, candidateCommit, baselineDir, candidateDir) {
  assert(/^[A-Za-z0-9_-]{1,100}$/.test(runId));
  assert(SHA.test(baselineCommit) && SHA.test(candidateCommit));
  const before = committedInputs(baselineDir, baselineCommit),
    after = committedInputs(candidateDir, candidateCommit);
  mkdirSync(root);
  const plan = {
    schemaVersion: 1,
    featureIds: ["F043.layout", "F043.interaction"],
    runId,
    createdAt: new Date().toISOString(),
    baselineCommit,
    candidateCommit,
    baselineFixtureHashes: before.fixtures,
    candidateFixtureHashes: after.fixtures,
    baselineFonts: before.fonts,
    candidateFonts: after.fonts,
    scenarios: SCENARIOS,
    policy: POLICY,
    referenceKind: "synthetic-baseline",
    publication: "public-synthetic-only",
  };
  put(root, "plan.json", plan);
  initCaptureBundle(join(root, "clean"), {
    runId,
    baselineCommit,
    candidateCommit,
    baselineFixtureHashes: before.fixtures,
    candidateFixtureHashes: after.fixtures,
  });
  return plan;
}

function runPhase(root, phase, sourceDirectory) {
  assert(SCENARIOS.includes(phase));
  const plan = json(evidenceFile(root, "plan.json")),
    index = SCENARIOS.indexOf(phase);
  if (index)
    assert(
      existsSync(join(root, `${phasePath(SCENARIOS[index - 1])}/runner.json`)),
      "Prior scenario has not completed"
    );
  if (phase === "interaction-defect" || phase === "after")
    assert(
      existsSync(
        join(
          root,
          `reports/${phase === "after" ? "interaction-defect" : "layout-defect"}-detected.json`
        )
      ),
      "Prior defect has not been detected"
    );
  const sourceCommit =
    clean(phase) && phase !== "after" ? plan.baselineCommit : plan.candidateCommit;
  if (clean(phase)) prepareCapturePhase(join(root, "clean"), phase);
  else {
    mkdirSync(join(root, "probes"), { recursive: true });
    mkdirSync(join(root, phasePath(phase)));
    put(root, `${phasePath(phase)}/phase.json`, {
      schemaVersion: 1,
      runId: plan.runId,
      phase,
      sourceCommit,
      startedAt: new Date().toISOString(),
    });
  }
  const harness = fileURLToPath(new URL("..", import.meta.url));
  const invocation = spawnSync(
    process.execPath,
    [
      join(harness, "node_modules/@playwright/test/cli.js"),
      "test",
      "--config",
      join(harness, "playwright.visual-report.config.ts"),
    ],
    {
      cwd: resolve(sourceDirectory),
      stdio: "inherit",
      env: {
        ...process.env,
        FOLIO_REPORT_ROOT: root,
        FOLIO_REPORT_SCENARIO: phase,
        FOLIO_VISUAL_ROOT: join(root, clean(phase) ? "clean" : "probes"),
        FOLIO_CAPTURE_PHASE: phase,
        FOLIO_VISUAL_RUN_ID: plan.runId,
        FOLIO_EXPECTED_SOURCE_COMMIT: sourceCommit,
        FOLIO_HARNESS_COMMIT: plan.candidateCommit,
      },
    }
  );
  put(root, `${phasePath(phase)}/runner.json`, {
    phase,
    sourceCommit,
    exitCode: invocation.status,
    signal: invocation.signal,
    completedAt: new Date().toISOString(),
    intentionalNegativeTest: phase === "interaction-defect",
  });
  assert.equal(invocation.signal, null);
  assert.equal(
    invocation.status,
    phase === "interaction-defect" ? 1 : 0,
    "Unexpected browser process exit"
  );
  readStage(root, phase); // Arbitrary browser failures never count as the intended assertion defect.
}

async function compile(root) {
  assert(!existsSync(join(root, "report.json")), "Final report cannot be overwritten");
  const planFile = evidenceFile(root, "plan.json"),
    plan = json(planFile);
  assert.deepEqual(plan.scenarios, SCENARIOS);
  assert.deepEqual(plan.policy, POLICY);
  let previous = Date.parse(plan.createdAt);
  for (const phase of SCENARIOS) {
    const marker = json(evidenceFile(root, `${phasePath(phase)}/phase.json`));
    const runner = json(evidenceFile(root, `${phasePath(phase)}/runner.json`));
    const source = clean(phase) && phase !== "after" ? plan.baselineCommit : plan.candidateCommit;
    assert.equal(marker.runId, plan.runId);
    assert.equal(marker.phase, phase);
    assert.equal(marker.sourceCommit, source);
    assert.equal(runner.phase, phase);
    assert.equal(runner.sourceCommit, source);
    assert.equal(runner.signal, null);
    assert.equal(runner.exitCode, phase === "interaction-defect" ? 1 : 0);
    const start = Date.parse(marker.startedAt),
      end = Date.parse(runner.completedAt);
    assert(
      Number.isFinite(start) && start >= previous && end >= start,
      "Scenario chronology is invalid"
    );
    previous = end;
    readStage(root, phase);
  }
  const ledger = compileCaptureBundle(join(root, "clean"));
  const reports = [];
  for (const [a, b, name] of [
    ["reference", "before", "baseline-repeat"],
    ["reference", "after", "reference-repaired"],
    ["before", "after", "before-repaired"],
  ]) {
    const report = await compareStages(root, a, b, name);
    reports.push(report);
  }
  for (const phase of ["layout-defect", "interaction-defect"]) {
    const report = json(evidenceFile(root, `reports/${phase}.json`));
    requireDetected(report, phase);
    assert.deepEqual(report.policy, POLICY);
    const before = readStage(root, "before"),
      probe = readStage(root, phase);
    assert.deepEqual(report.leftReport, before.report);
    assert.deepEqual(report.rightReport, probe.report);
    for (const row of report.comparisons) {
      assert.deepEqual(
        row.left,
        before.captures.find(c => c.project === row.project)
      );
      assert.deepEqual(
        row.right,
        probe.captures.find(c => c.project === row.project)
      );
      assert.deepEqual(
        row.pixels.differenceImage,
        record(evidenceFile(root, row.pixels.differenceImage.path))
      );
    }
    const receipt = json(evidenceFile(root, `reports/${phase}-detected.json`));
    assert.equal(receipt.comparatorExitCode, 1);
    assert.equal(receipt.report.sha256, evidenceFile(root, `reports/${phase}.json`).sha256);
  }
  const result = {
    schemaVersion: 1,
    runId: plan.runId,
    sourceCommit: plan.candidateCommit,
    baselineCommit: plan.baselineCommit,
    compiledAt: new Date().toISOString(),
    plan: record(planFile),
    cleanLedger: record(evidenceFile(root, "clean/ledger.json")),
    cleanLedgerStatus: ledger.status,
    policy: POLICY,
    features: plan.featureIds.map(featureId => ({
      featureId,
      defect: featureId === "F043.layout" ? "layout-defect" : "interaction-defect",
      repairRound: 1,
      reference: "clean/reference/results.json",
      before: "clean/before/results.json",
      after: "clean/after/results.json",
      failureReport: record(
        evidenceFile(
          root,
          `reports/${featureId === "F043.layout" ? "layout-defect" : "interaction-defect"}.json`
        )
      ),
      repairs: reports.map(r => record(evidenceFile(root, `reports/${r.name}.json`))),
    })),
    status: reports.every(r => r.status === "PASS")
      ? "SYNTHETIC_DETECTION_AND_REPAIR_PASS_REVIEW_PENDING"
      : "FAIL",
    limitations: [
      "No original reference-site equivalence is claimed; F001/F003 remain prerequisites",
      "Zero tolerance, no masks/crops/resizing; incomparable inputs require structural review and fail this pixel gate",
      "Intentional negative fixtures remain failed reports; only clean actual after runs may pass",
      "Original screenshots and browser assertions require independent review; this is not F044 approval or a merge decision",
    ],
  };
  put(root, "report.json", result);
  assert.equal(
    result.status,
    "SYNTHETIC_DETECTION_AND_REPAIR_PASS_REVIEW_PENDING",
    "Unresolved repaired differences reject the report"
  );
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, directory, ...args] = process.argv.slice(2);
  assert(directory, "An exclusive evidence root is required");
  const root = resolve(directory);
  if (command === "init") initialize(root, ...args);
  else if (command === "run-phase") runPhase(root, ...args);
  else if (command === "compare-probe") {
    const report = await compareStages(root, "before", args[0], args[0]);
    process.exitCode = report.status === "PASS" ? 0 : 1;
  } else if (command === "detect") {
    const phase = args[0];
    assert(["layout-defect", "interaction-defect"].includes(phase));
    const run = spawnSync(
      process.execPath,
      [fileURLToPath(import.meta.url), "compare-probe", root, phase],
      { stdio: "inherit" }
    );
    assert.equal(run.signal, null);
    assert.equal(run.status, 1, "Comparator must really fail for the intentional defect");
    const report = evidenceFile(root, `reports/${phase}.json`);
    requireDetected(json(report), phase);
    put(root, `reports/${phase}-detected.json`, {
      phase,
      comparatorExitCode: run.status,
      report: record(report),
      status: "INTENTIONAL_DEFECT_DETECTED",
      acceptance: false,
    });
  } else if (command === "compile") await compile(root);
  else throw new Error(`Unknown command: ${command}`);
  console.log(`F043 ${command}: ${root}`);
}

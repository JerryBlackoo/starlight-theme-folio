import assert from "node:assert/strict";
import test from "node:test";
import { evaluateGate } from "../../scripts/verify-independent-review.mjs";

const head = "a".repeat(40);
const hash = "b".repeat(64);
const pullRequest = {
  state: "open",
  head: { sha: head },
  user: { id: 10, login: "author" },
};
const baseManifest = {
  schema: "folio.independent-review-evidence/v1",
  feature_id: "F-016.layout",
  evidence_kind: "ui",
  required_checks: ["verify"],
  captures: [
    { stage: "reference", evidence_id: "synthetic-ref", sha256: hash, route: "/fixture/", viewport: "1440x900", theme: "light" },
    { stage: "before", evidence_id: "synthetic-before", sha256: hash, route: "/fixture/", viewport: "1440x900", theme: "light" },
    { stage: "after", evidence_id: "synthetic-after", sha256: hash, route: "/fixture/", viewport: "1440x900", theme: "light" },
  ],
  test_assertions: [{ id: "A-01", name: "theme setting persists after reload", result: "passed" }],
  differences: [],
  blockers: [],
};
const reviews = [{
  state: "APPROVED",
  commit_id: head,
  submitted_at: "2026-12-26T05:00:00Z",
  user: { id: 20, login: "independent-reviewer" },
}];
const checkRuns = [{ name: "verify", head_sha: head, status: "completed", conclusion: "success" }];
const changedFiles = ["packages/starlight-theme-folio/styles/palette.css"];

function evaluate(overrides = {}) {
  return evaluateGate({
    manifest: structuredClone(baseManifest),
    pullRequest,
    reviews,
    checkRuns,
    changedFiles,
    ...overrides,
  });
}

test("accepts a complete synthetic visual review bound to current head and external approval", () => {
  const result = evaluate();
  assert.equal(result.accepted, true);
  assert.deepEqual(result.errors, []);
});

test("rejects missing reference, before, or after screenshots", () => {
  for (const stage of ["reference", "before", "after"]) {
    const manifest = structuredClone(baseManifest);
    manifest.captures = manifest.captures.filter((capture) => capture.stage !== stage);
    const result = evaluate({ manifest });
    assert.equal(result.accepted, false, stage);
    assert.ok(result.errors.some((error) => error.includes(`Missing ${stage} screenshot evidence`)));
  }
});

test("rejects missing or failed functional assertions", () => {
  for (const testAssertions of [[], [{ id: "A-01", name: "click search", result: "failed" }]]) {
    const manifest = structuredClone(baseManifest);
    manifest.test_assertions = testAssertions;
    assert.equal(evaluate({ manifest }).accepted, false);
  }
});

test("rejects a self-review and a review tied to an outdated commit", () => {
  const selfApproval = [{ ...reviews[0], user: pullRequest.user }];
  const staleApproval = [{ ...reviews[0], commit_id: "c".repeat(40) }];
  assert.ok(evaluate({ reviews: selfApproval }).errors.some((error) => error.includes("No independent approval")));
  assert.ok(evaluate({ reviews: staleApproval }).errors.some((error) => error.includes("No independent approval")));
});

test("rejects failed, pending, or missing required CI checks", () => {
  for (const rows of [
    [{ name: "verify", head_sha: head, status: "completed", conclusion: "failure" }],
    [{ name: "verify", head_sha: head, status: "in_progress", conclusion: null }],
    [],
  ]) {
    assert.ok(evaluate({ checkRuns: rows }).errors.some((error) => error.includes("Required check verify")));
  }
});

test("rejects unresolved differences and blockers", () => {
  const manifest = structuredClone(baseManifest);
  manifest.differences = [{ id: "D-01", resolution: "open", resolution_note: "still visible" }];
  manifest.blockers = ["reference page inaccessible"];
  const result = evaluate({ manifest });
  assert.equal(result.accepted, false);
  assert.ok(result.errors.some((error) => error.includes("Difference D-01 is unresolved")));
  assert.ok(result.errors.some((error) => error.includes("Blockers")));
});

test("all package source and runtime paths require UI evidence", () => {
  const manifest = {
    schema: baseManifest.schema,
    feature_id: "F-044.gate",
    evidence_kind: "non_ui",
    required_checks: ["verify"],
    test_assertions: [{ id: "A-01", name: "gate rejects invalid samples", result: "passed" }],
    evidence_artifacts: [{ evidence_id: "synthetic-test-report", sha256: hash }],
    differences: [],
    blockers: [],
  };
  const uiPaths = [
    "packages/starlight-theme-folio/options.ts",
    "packages/starlight-theme-folio/markdown/renderer.ts",
    "packages/starlight-theme-folio/print/print.css",
    "packages/starlight-theme-folio/schema.ts",
    "packages/starlight-theme-folio/types.d.ts",
    "packages/starlight-theme-folio/assets/logo.svg",
    "packages/starlight-theme-folio/components/card.astro",
    "packages/starlight-theme-folio/styles/theme.css",
    "packages/starlight-theme-folio/routes/index.astro",
    "packages/starlight-theme-folio/lib/render.ts",
    "src/content.config.ts",
  ];
  for (const path of uiPaths) {
    const result = evaluate({ manifest, changedFiles: [path] });
    assert.ok(result.errors.some((error) => error.includes("UI changes require")), path);
  }
});

test("package metadata, license, and documentation are not classified as UI source", () => {
  const manifest = {
    schema: baseManifest.schema,
    feature_id: "F-044.gate",
    evidence_kind: "non_ui",
    required_checks: ["verify"],
    test_assertions: [{ id: "A-01", name: "gate rejects invalid samples", result: "passed" }],
    evidence_artifacts: [{ evidence_id: "synthetic-test-report", sha256: hash }],
    differences: [],
    blockers: [],
  };
  for (const path of [
    "packages/starlight-theme-folio/package.json",
    "packages/starlight-theme-folio/README.md",
    "packages/starlight-theme-folio/LICENSE",
    "packages/starlight-theme-folio/docs/options.md",
  ]) {
    assert.equal(evaluate({ manifest, changedFiles: [path] }).accepted, true, path);
  }
});

test("engineering work can use test evidence without inventing screenshots", () => {
  const manifest = {
    schema: baseManifest.schema,
    feature_id: "F-044.gate",
    evidence_kind: "non_ui",
    required_checks: ["verify"],
    test_assertions: [{ id: "A-01", name: "gate rejects invalid samples", result: "passed" }],
    evidence_artifacts: [{ evidence_id: "synthetic-test-report", sha256: hash }],
    differences: [],
    blockers: [],
  };
  const result = evaluate({ manifest, changedFiles: ["scripts/verify-independent-review.mjs"] });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.errors, []);
});

test("feedback does not clear an outstanding current-head change request", () => {
  const reviewer = { id: 30, login: "another-reviewer" };
  const request = { ...reviews[0], user: reviewer, state: "CHANGES_REQUESTED" };
  const comment = { ...request, state: "COMMENTED", submitted_at: "2026-12-26T05:01:00Z" };
  const result = evaluate({ reviews: [...reviews, request, comment] });
  assert.equal(result.accepted, false);
  assert.ok(result.errors.some(error => error.includes("still requests changes")));
});

test("feedback and pending reviews do not clear an exact-head approval", () => {
  const comment = { ...reviews[0], state: "COMMENTED", submitted_at: "2026-12-26T05:01:00Z" };
  const pending = { ...reviews[0], state: "PENDING", submitted_at: null };
  assert.equal(evaluate({ reviews: [...reviews, comment, pending] }).accepted, true);
});

test("the latest explicit decision still replaces an earlier decision", () => {
  const approval = { ...reviews[0], submitted_at: "2026-12-26T05:01:00Z" };
  const request = { ...reviews[0], state: "CHANGES_REQUESTED" };
  assert.equal(evaluate({ reviews: [approval, request] }).accepted, true);
});

test("a dismissed decision requires a fresh approval instead of reviving an earlier approval", () => {
  const dismissed = { ...reviews[0], state: "DISMISSED", submitted_at: "2026-12-26T05:01:00Z" };
  const comment = { ...reviews[0], state: "COMMENTED", submitted_at: "2026-12-26T05:02:00Z" };
  const fresh = { ...reviews[0], submitted_at: "2026-12-26T05:03:00Z" };
  assert.equal(evaluate({ reviews: [...reviews, dismissed, comment] }).accepted, false);
  assert.equal(evaluate({ reviews: [...reviews, dismissed, comment, fresh] }).accepted, true);
});

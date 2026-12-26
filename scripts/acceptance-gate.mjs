import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { evidenceFile, POLICY } from "./visual-report.mjs";
import { PHASES, PROJECTS, STEPS } from "./visual-capture-bundle.mjs";

export const DEPENDENCIES = ["F001", "F003", "F041", "F042", "F043"];
export const COMPARISONS = ["baseline-repeat", "reference-repaired", "before-repaired"];
const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const FEATURE = /^F\d{3}\.[a-z][a-z0-9.-]*$/;
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const identity = value => `${value.phase}/${value.project}`;
const parsed = value => JSON.parse(value.data.toString("utf8"));

export function checkedEvidence(root, record) {
  assert(record && typeof record === "object", "Evidence record is required");
  assert.match(record.sha256, HASH, "Evidence SHA256 is required");
  assert(Number.isSafeInteger(record.bytes) && record.bytes > 0, "Evidence size is required");
  const actual = evidenceFile(root, record.path);
  assert.equal(actual.bytes, record.bytes, `Evidence size changed: ${record.path}`);
  assert.equal(actual.sha256, record.sha256, `Evidence hash changed: ${record.path}`);
  return actual;
}

function checkCapture(root, capture, expected) {
  const project = PROJECTS.find(value => value.name === capture.project);
  assert(project && PHASES.includes(capture.phase), "Unknown capture matrix entry");
  const source = capture.phase === "after" ? expected.headCommit : expected.baselineCommit;
  const image = checkedEvidence(root, capture.screenshot);
  assert(image.data.subarray(0, 8).equals(PNG), "Original PNG is required");
  assert(image.data.length > 24 && image.data.toString("ascii", 12, 16) === "IHDR");
  assert.equal(image.data.readUInt32BE(16), project.viewport.width);
  assert(image.data.readUInt32BE(20) >= project.viewport.height, "Full viewport must be present");
  const metadataFile = checkedEvidence(root, capture.metadata);
  const metadata = parsed(metadataFile);
  assert.equal(metadata.featureId, expected.captureFeatureId, "Capture feature differs");
  assert.equal(metadata.phase, capture.phase);
  assert.equal(metadata.project, capture.project);
  assert.equal(metadata.sourceCommit, source, "Capture source differs");
  assert.deepEqual(metadata.viewport, project.viewport);
  assert.equal(metadata.theme, project.theme);
  assert.deepEqual(metadata.scroll, { x: 0, y: 0 });
  assert.equal(metadata.screenshot.sha256, image.sha256);
  assert.equal(metadata.screenshot.area, "full-page");
  const custody = parsed(checkedEvidence(root, capture.custody));
  assert.equal(custody.phase, capture.phase);
  assert.equal(custody.sourceCommit, source);
  assert.equal(custody.harnessCommit, expected.headCommit);
  assert.equal(custody.metadataSha256, metadataFile.sha256);
  assert.deepEqual(
    custody.steps.map(step => step.id),
    STEPS,
    "Every functional assertion is required"
  );
  assert(
    custody.steps.every(step => step.status === "passed"),
    "A functional assertion failed"
  );
  const trace = checkedEvidence(root, capture.trace);
  assert(
    trace.bytes > 30 && trace.data.subarray(0, 4).equals(Buffer.from("PK\u0003\u0004")),
    "Trace ZIP is required"
  );
  return { identity: identity(capture), path: image.path, sha256: image.sha256 };
}

function checkComparison(root, record, expected, captures) {
  const report = parsed(checkedEvidence(root, record));
  assert(COMPARISONS.includes(report.name), "Unexpected comparison report");
  assert.equal(report.status, "PASS", "Unresolved comparison report");
  assert.deepEqual(report.policy, POLICY, "Comparison policy changed");
  const pairs = {
    "baseline-repeat": ["reference", "before"],
    "reference-repaired": ["reference", "after"],
    "before-repaired": ["before", "after"],
  };
  assert.deepEqual(
    report.comparisons.map(row => row.project).sort(),
    PROJECTS.map(row => row.name).sort()
  );
  for (const row of report.comparisons) {
    assert.equal(row.status, "PASS", "Unresolved visual difference");
    assert.deepEqual(row.reasons, []);
    assert.equal(row.pixels.changedPixels, 0);
    assert.equal(row.pixels.dimensionChanged, false);
    assert.equal(row.pixels.bounds, null);
    assert.deepEqual(row.pixels.dimensions.left, row.pixels.dimensions.right);
    assert.deepEqual([row.left.phase, row.right.phase], pairs[report.name]);
    for (const side of [row.left, row.right]) {
      assert.equal(side.project, row.project);
      assert.equal(side.testStatus, "passed", "A browser assertion failed");
      assert.deepEqual(side.assertionErrors, []);
      assert.equal(
        side.sourceCommit,
        side.phase === "after" ? expected.headCommit : expected.baselineCommit
      );
      const capture = captures.find(value => identity(value) === `${side.phase}/${row.project}`);
      assert(capture, "Comparison has no matching original capture");
      assert.deepEqual(
        side.screenshot,
        capture.screenshot,
        "Comparison uses a different screenshot"
      );
      assert.deepEqual(side.trace, capture.trace, "Comparison uses a different trace");
      checkedEvidence(root, side.screenshot);
      checkedEvidence(root, side.trace);
    }
    checkedEvidence(root, row.pixels.differenceImage);
  }
  return report.name;
}

function checkCI(root, evidence, expected) {
  const run = parsed(checkedEvidence(root, evidence.run));
  const jobs = parsed(checkedEvidence(root, evidence.jobs));
  assert.equal(run.id, expected.id);
  assert.equal(run.head_sha, expected.headCommit, "CI is stale");
  assert.equal(run.status, "completed", "CI is incomplete");
  assert.equal(run.conclusion, "success", "CI failed");
  assert.equal(jobs.total_count, jobs.jobs.length, "CI job list is incomplete");
  const matching = jobs.jobs.filter(job => job.name === expected.job);
  assert.equal(matching.length, 1, "Required CI job is missing or ambiguous");
  const job = matching[0];
  assert.equal(job.run_id, run.id);
  assert.equal(job.head_sha, run.head_sha);
  assert.equal(job.status, "completed");
  assert.equal(job.conclusion, "success");
  assert(Number.isSafeInteger(job.runner_id) && job.runner_id > 0, "CI never received a runner");
  assert(job.steps.length > 0, "CI has no actual steps");
  assert(
    job.steps.every(step => step.status === "completed" && step.conclusion === "success"),
    "A CI step did not pass"
  );
}

/** This validates evidence and explicit operator context; it does not authenticate agent identity. */
export function evaluateAcceptance(root, packet, expected) {
  const blockers = [];
  const check = (code, operation) => {
    try {
      operation();
    } catch (error) {
      blockers.push({ code, message: error.message });
    }
  };
  const captures = [];
  check("context", () => {
    assert.match(expected.featureId, FEATURE);
    assert.match(expected.captureFeatureId, FEATURE);
    assert.match(expected.headCommit, SHA);
    assert.match(expected.baselineCommit, SHA);
    assert.equal(typeof expected.authorAgent, "string");
    assert(expected.authorAgent.trim());
    assert.equal(typeof expected.reviewerAgent, "string");
    assert(
      expected.reviewerAgent.trim() && expected.reviewerAgent !== expected.authorAgent,
      "Self review is forbidden"
    );
    assert(
      Number.isSafeInteger(expected.reviewCommentId) && expected.reviewCommentId > 0,
      "Expected review receipt identity is required"
    );
    assert(
      Array.isArray(expected.ci) && expected.ci.length > 0,
      "Expected CI identities are required"
    );
    assert.equal(new Set(expected.ci.map(run => run.id)).size, expected.ci.length);
    for (const run of expected.ci) assert(Number.isSafeInteger(run.id) && run.id > 0 && run.job);
  });
  check("subject", () => {
    assert.equal(packet.schemaVersion, 1);
    assert.equal(packet.featureId, expected.featureId);
    assert.equal(packet.headCommit, expected.headCommit);
    assert.equal(packet.baselineCommit, expected.baselineCommit);
    assert.equal(packet.authorAgent, expected.authorAgent);
  });
  check("reference", () => {
    assert.equal(
      packet.reference.status,
      "verified",
      "Reference access or evidence remains blocked"
    );
    const reference = parsed(checkedEvidence(root, packet.reference.receipt));
    assert.equal(reference.status, "verified");
    assert.equal(reference.featureId, expected.featureId);
    assert.equal(reference.kind, "private-reference");
    assert.equal(reference.access, "allowed");
    assert.equal(reference.rightsRecorded, true);
  });
  check("capture-matrix", () => {
    assert.deepEqual(
      packet.captures.map(identity).sort(),
      PHASES.flatMap(phase => PROJECTS.map(project => `${phase}/${project.name}`)).sort()
    );
  });
  for (const capture of Array.isArray(packet.captures) ? packet.captures : [])
    check(`capture:${identity(capture)}`, () =>
      captures.push(checkCapture(root, capture, expected))
    );
  check("comparisons", () => {
    assert.deepEqual(
      packet.comparisons
        .map(record => checkComparison(root, record, expected, packet.captures))
        .sort(),
      [...COMPARISONS].sort()
    );
  });
  check("ci", () => {
    assert.equal(packet.ci.length, expected.ci.length);
    for (const run of expected.ci) {
      const rows = packet.ci.filter(row => row.id === run.id);
      assert.equal(rows.length, 1);
      checkCI(root, rows[0], { ...run, headCommit: expected.headCommit });
    }
  });
  check("independent-review", () => {
    const review = packet.review;
    assert.equal(
      review.reviewerAgent,
      expected.reviewerAgent,
      "Reviewer differs from operator context"
    );
    assert.notEqual(review.reviewerAgent, packet.authorAgent, "Self review is forbidden");
    assert.equal(review.headCommit, expected.headCommit, "Review is stale");
    assert.equal(review.decision, "accepted", "Independent acceptance is missing");
    assert.equal(review.assertionsReviewed, true);
    assert.deepEqual(review.unresolvedDifferences, []);
    assert.deepEqual(
      review.viewedImages,
      captures,
      "Every original image must be reviewed by identity"
    );
    const receipt = parsed(checkedEvidence(root, review.receipt));
    assert.equal(receipt.id, expected.reviewCommentId);
    assert.equal(typeof receipt.html_url, "string");
    assert(receipt.body.includes(expected.headCommit), "Review receipt does not name the source");
  });
  check("dependencies", () => {
    assert.deepEqual(packet.dependencies.map(row => row.id).sort(), [...DEPENDENCIES].sort());
    for (const dependency of packet.dependencies) {
      assert.equal(dependency.status, "accepted", `Dependency remains open: ${dependency.id}`);
      const receipt = parsed(checkedEvidence(root, dependency.receipt));
      assert.equal(receipt.id, dependency.id);
      assert.equal(receipt.issueState, "closed");
      assert.equal(receipt.pullRequestMerged, true);
      assert.match(receipt.mergeCommit, SHA);
    }
  });
  return {
    schemaVersion: 1,
    featureId: packet.featureId,
    headCommit: packet.headCommit,
    status: blockers.length ? "BLOCKED" : "MECHANICAL_CHECKS_PASS_AUTHORITY_REVIEW_REQUIRED",
    blockers,
    checkedCaptures: captures.length,
    mergeAllowed: false,
    issueClosureAllowed: false,
    authority:
      "Hashes prove byte identity, not authorship or independent work. The merge operator must verify reviewer independence and current GitHub gates separately.",
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [root, packetPath, contextPath, output] = process.argv.slice(2);
  assert(
    root && packetPath && contextPath && output,
    "Usage: acceptance-gate ROOT PACKET OPERATOR_CONTEXT NEW_RESULT"
  );
  const packet = JSON.parse(readFileSync(packetPath, "utf8"));
  const context = JSON.parse(readFileSync(contextPath, "utf8"));
  const result = evaluateAcceptance(root, packet, context);
  writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, { flag: "wx" });
  process.stdout.write(`${result.status}\n`);
  process.exitCode = result.blockers.length ? 1 : 0;
}

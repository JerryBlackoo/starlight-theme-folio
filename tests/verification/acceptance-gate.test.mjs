import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { test } from "node:test";
import { DEPENDENCIES, COMPARISONS, evaluateAcceptance } from "../../scripts/acceptance-gate.mjs";
import { POLICY } from "../../scripts/visual-report.mjs";
import { PHASES, PROJECTS, STEPS } from "../../scripts/visual-capture-bundle.mjs";

// Generated solid-color PNGs and receipt objects are unit fixtures, never browser/reviewer evidence.
function png(width, height) {
  const crc = bytes => {
    let value = 0xffffffff;
    for (const byte of bytes) {
      value ^= byte;
      for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    }
    return (value ^ 0xffffffff) >>> 0;
  };
  const chunk = (name, bytes) => {
    const result = Buffer.alloc(12 + bytes.length);
    result.writeUInt32BE(bytes.length, 0);
    result.write(name, 4);
    bytes.copy(result, 8);
    result.writeUInt32BE(crc(result.subarray(4, 8 + bytes.length)), 8 + bytes.length);
    return result;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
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

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "folio-acceptance-contract-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, value) => {
    const bytes = Buffer.isBuffer(value) ? value : Buffer.from(`${JSON.stringify(value)}\n`);
    writeFileSync(join(root, path), bytes);
    return { path, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  };
  const json = record => JSON.parse(readFileSync(join(root, record.path), "utf8"));
  const expected = {
    featureId: "F044.contract",
    captureFeatureId: "F042.capture",
    headCommit: "a".repeat(40),
    baselineCommit: "b".repeat(40),
    authorAgent: "fixture-author",
    reviewerAgent: "fixture-independent-reviewer",
    reviewCommentId: 99,
    ci: [{ id: 7, job: "browser" }],
  };
  const captures = PHASES.flatMap(phase =>
    PROJECTS.map(project => {
      const name = `${phase}-${project.name}`;
      const source = phase === "after" ? expected.headCommit : expected.baselineCommit;
      const screenshot = put(`${name}.png`, png(project.viewport.width, project.viewport.height));
      const metadata = put(`${name}-metadata.json`, {
        featureId: expected.captureFeatureId,
        phase,
        project: project.name,
        sourceCommit: source,
        viewport: project.viewport,
        theme: project.theme,
        scroll: { x: 0, y: 0 },
        screenshot: { area: "full-page", sha256: screenshot.sha256 },
      });
      const custody = put(`${name}-custody.json`, {
        phase,
        sourceCommit: source,
        harnessCommit: expected.headCommit,
        metadataSha256: metadata.sha256,
        steps: STEPS.map(id => ({ id, status: "passed" })),
      });
      const trace = put(
        `${name}-trace.zip`,
        Buffer.concat([Buffer.from("PK\u0003\u0004"), Buffer.alloc(40)])
      );
      return { phase, project: project.name, screenshot, metadata, custody, trace };
    })
  );
  const pairs = [
    ["reference", "before"],
    ["reference", "after"],
    ["before", "after"],
  ];
  const comparisons = COMPARISONS.map((name, index) =>
    put(`${name}.json`, {
      name,
      status: "PASS",
      policy: POLICY,
      comparisons: PROJECTS.map(project => {
        const sides = pairs[index].map(phase => {
          const capture = captures.find(row => row.phase === phase && row.project === project.name);
          return {
            phase,
            project: project.name,
            sourceCommit: phase === "after" ? expected.headCommit : expected.baselineCommit,
            testStatus: "passed",
            assertionErrors: [],
            screenshot: capture.screenshot,
            trace: capture.trace,
          };
        });
        return {
          project: project.name,
          status: "PASS",
          reasons: [],
          left: sides[0],
          right: sides[1],
          pixels: {
            changedPixels: 0,
            dimensionChanged: false,
            bounds: null,
            dimensions: { left: project.viewport, right: project.viewport },
            differenceImage: put(
              `${name}-${project.name}-difference.png`,
              png(project.viewport.width, project.viewport.height)
            ),
          },
        };
      }),
    })
  );
  const run = put("run.json", {
    id: 7,
    head_sha: expected.headCommit,
    status: "completed",
    conclusion: "success",
  });
  const jobs = put("jobs.json", {
    total_count: 1,
    jobs: [
      {
        name: "browser",
        run_id: 7,
        head_sha: expected.headCommit,
        status: "completed",
        conclusion: "success",
        runner_id: 12,
        steps: [{ status: "completed", conclusion: "success" }],
      },
    ],
  });
  const packet = {
    schemaVersion: 1,
    featureId: expected.featureId,
    headCommit: expected.headCommit,
    baselineCommit: expected.baselineCommit,
    authorAgent: expected.authorAgent,
    reference: {
      status: "verified",
      receipt: put("reference.json", {
        featureId: expected.featureId,
        status: "verified",
        kind: "private-reference",
        access: "allowed",
        rightsRecorded: true,
        fixtureOnly: true,
      }),
    },
    captures,
    comparisons,
    ci: [{ id: 7, run, jobs }],
    review: {
      reviewerAgent: expected.reviewerAgent,
      headCommit: expected.headCommit,
      decision: "accepted",
      assertionsReviewed: true,
      unresolvedDifferences: [],
      viewedImages: captures.map(row => ({
        identity: `${row.phase}/${row.project}`,
        path: row.screenshot.path,
        sha256: row.screenshot.sha256,
      })),
      receipt: put("review.json", {
        id: 99,
        html_url: "https://github.com/example/fixture/issues/1#issuecomment-99",
        body: `UNIT FIXTURE ONLY ${expected.headCommit}`,
      }),
    },
    dependencies: DEPENDENCIES.map(id => ({
      id,
      status: "accepted",
      receipt: put(`${id}.json`, {
        id,
        issueState: "closed",
        pullRequestMerged: true,
        mergeCommit: "c".repeat(40),
        fixtureOnly: true,
      }),
    })),
  };
  return {
    root,
    expected,
    packet,
    put,
    json,
    evaluate: () => evaluateAcceptance(root, packet, expected),
  };
}

test("complete unit contract remains mechanical and cannot authorize merge or closure", t => {
  const result = fixture(t).evaluate();
  assert.equal(result.status, "MECHANICAL_CHECKS_PASS_AUTHORITY_REVIEW_REQUIRED");
  assert.equal(result.checkedCaptures, 12);
  assert.equal(result.mergeAllowed, false);
  assert.equal(result.issueClosureAllowed, false);
});

const cases = [
  [
    "missing screenshot file",
    f => rmSync(join(f.root, f.packet.captures[0].screenshot.path)),
    "capture:",
  ],
  [
    "changed original screenshot",
    f => writeFileSync(join(f.root, f.packet.captures[0].screenshot.path), "changed"),
    "capture:",
  ],
  ["omitted capture matrix entry", f => f.packet.captures.pop(), "capture-matrix"],
  [
    "duplicated capture matrix entry",
    f => (f.packet.captures[1] = f.packet.captures[0]),
    "capture-matrix",
  ],
  [
    "missing functional assertion",
    f => {
      const c = f.packet.captures[0];
      const d = f.json(c.custody);
      d.steps.pop();
      c.custody = f.put(c.custody.path, d);
    },
    "capture:",
  ],
  [
    "failed functional assertion",
    f => {
      const c = f.packet.captures[0];
      const d = f.json(c.custody);
      d.steps[3].status = "failed";
      c.custody = f.put(c.custody.path, d);
    },
    "capture:",
  ],
  [
    "stale source metadata",
    f => {
      const c = f.packet.captures[0];
      const d = f.json(c.metadata);
      d.sourceCommit = "d".repeat(40);
      c.metadata = f.put(c.metadata.path, d);
    },
    "capture:",
  ],
  ["missing trace", f => rmSync(join(f.root, f.packet.captures[0].trace.path)), "capture:"],
  ["missing feature id", f => delete f.packet.featureId, "subject"],
  [
    "self assessment",
    f => (f.packet.review.reviewerAgent = f.packet.authorAgent),
    "independent-review",
  ],
  [
    "self-selected operator reviewer",
    f => (f.expected.reviewerAgent = f.expected.authorAgent),
    "context",
  ],
  ["stale review", f => (f.packet.review.headCommit = "d".repeat(40)), "independent-review"],
  ["review missed an original", f => f.packet.review.viewedImages.pop(), "independent-review"],
  [
    "review did not inspect assertions",
    f => (f.packet.review.assertionsReviewed = false),
    "independent-review",
  ],
  [
    "review records unresolved differences",
    f => f.packet.review.unresolvedDifferences.push("title clipped"),
    "independent-review",
  ],
  [
    "scoped-only review is not full acceptance",
    f => (f.packet.review.decision = "scoped-only"),
    "independent-review",
  ],
  [
    "failed CI",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.run);
      d.conclusion = "failure";
      r.run = f.put(r.run.path, d);
    },
    "ci",
  ],
  [
    "stale CI",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.run);
      d.head_sha = "d".repeat(40);
      r.run = f.put(r.run.path, d);
    },
    "ci",
  ],
  [
    "incomplete CI",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.run);
      d.status = "in_progress";
      r.run = f.put(r.run.path, d);
    },
    "ci",
  ],
  [
    "unallocated runner",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.jobs);
      d.jobs[0].runner_id = 0;
      r.jobs = f.put(r.jobs.path, d);
    },
    "ci",
  ],
  [
    "CI with no steps",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.jobs);
      d.jobs[0].steps = [];
      r.jobs = f.put(r.jobs.path, d);
    },
    "ci",
  ],
  [
    "skipped CI step",
    f => {
      const r = f.packet.ci[0];
      const d = f.json(r.jobs);
      d.jobs[0].steps[0].conclusion = "skipped";
      r.jobs = f.put(r.jobs.path, d);
    },
    "ci",
  ],
  ["omitted expected CI context", f => (f.expected.ci = []), "context"],
  ["missing review context", f => delete f.expected.reviewCommentId, "context"],
  [
    "unresolved pixel difference",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      d.comparisons[0].pixels.changedPixels = 1;
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  [
    "zero pixels with failed browser assertion",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      d.comparisons[0].right.testStatus = "failed";
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  [
    "changed page dimensions",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      d.comparisons[0].pixels.dimensionChanged = true;
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  [
    "missing measurement",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      delete d.comparisons[0].pixels.changedPixels;
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  [
    "relaxed pixel policy",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      d.policy.allowedChangedPixels = 1;
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  [
    "incorrect comparison phase",
    f => {
      const d = f.json(f.packet.comparisons[0]);
      d.comparisons[0].right.phase = "reference";
      f.packet.comparisons[0] = f.put("baseline-repeat.json", d);
    },
    "comparisons",
  ],
  ["reference blocked", f => (f.packet.reference.status = "blocked"), "reference"],
  [
    "synthetic reference is not original-reference acceptance",
    f => {
      const d = f.json(f.packet.reference.receipt);
      d.kind = "synthetic-baseline";
      f.packet.reference.receipt = f.put("reference.json", d);
    },
    "reference",
  ],
  ["unaccepted dependency", f => (f.packet.dependencies[0].status = "blocked"), "dependencies"],
  [
    "unmerged dependency PR",
    f => {
      const r = f.packet.dependencies[0];
      const d = f.json(r.receipt);
      d.pullRequestMerged = false;
      r.receipt = f.put(r.receipt.path, d);
    },
    "dependencies",
  ],
  ["missing dependency", f => f.packet.dependencies.pop(), "dependencies"],
  ["path traversal", f => (f.packet.captures[0].screenshot.path = "../outside.png"), "capture:"],
  [
    "symlink evidence",
    f => {
      const c = f.packet.captures[0];
      symlinkSync(c.screenshot.path, join(f.root, "alias.png"));
      c.screenshot = { ...c.screenshot, path: "alias.png" };
    },
    "capture:",
  ],
];
for (const [name, mutate, code] of cases)
  test(`rejects ${name}`, t => {
    const f = fixture(t);
    mutate(f);
    const result = f.evaluate();
    assert.equal(result.status, "BLOCKED");
    assert(
      result.blockers.some(row => row.code.startsWith(code)),
      JSON.stringify(result.blockers)
    );
    assert.equal(result.mergeAllowed, false);
    assert.equal(result.issueClosureAllowed, false);
  });

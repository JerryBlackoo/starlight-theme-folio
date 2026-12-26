import assert from "node:assert/strict";
import test from "node:test";
import { collectAcceptanceGithubState } from "../../scripts/acceptance-github-state.mjs";

const HEAD = "a".repeat(40);
const BASE = "b".repeat(40);

function fixture() {
  const pull = {
    number: 53,
    state: "open",
    draft: true,
    changed_files: 1,
    head: { sha: HEAD },
    base: { sha: BASE, ref: "test/parent" },
    user: { id: 10, login: "shared-connector-account" },
  };
  return {
    before: structuredClone(pull),
    after: structuredClone(pull),
    baseBefore: { ref: "refs/heads/test/parent", object: { type: "commit", sha: BASE } },
    baseAfter: { ref: "refs/heads/test/parent", object: { type: "commit", sha: BASE } },
    reviews: [{ id: 20, commit_id: HEAD, state: "COMMENTED", user: pull.user }],
    checks: {
      total_count: 1,
      check_runs: [
        { id: 30, head_sha: HEAD, name: "verify", status: "completed", conclusion: "success" },
      ],
    },
    files: [{ filename: "scripts/example.mjs", status: "modified" }],
    headers: {},
    statuses: {},
  };
}

async function collect(data) {
  let pullReads = 0;
  let baseReads = 0;
  const calls = [];
  const result = await collectAcceptanceGithubState({
    repository: "fixture/repository",
    pullNumber: 53,
    headSha: HEAD,
    token: "synthetic-token-never-used-on-network",
    fetchImpl: async (url, options) => {
      assert(url.startsWith("https://api.github.com/repos/fixture/repository/"));
      assert.equal(options.redirect, "manual");
      calls.push(url);
      const key = url.endsWith("/pulls/53")
        ? pullReads++ === 0
          ? "before"
          : "after"
        : url.includes("/git/ref/heads/")
          ? baseReads++ === 0
            ? "baseBefore"
            : "baseAfter"
          : url.includes("/reviews?")
            ? "reviews"
            : url.includes("/check-runs?")
              ? "checks"
              : "files";
      return new Response(JSON.stringify(data[key]), {
        status: data.statuses[key] ?? 200,
        headers: data.headers[key] ?? {},
      });
    },
  });
  return { result, calls };
}

test("collects a synthetic current-head snapshot without granting acceptance", async () => {
  const { result, calls } = await collect(fixture());
  assert.equal(calls.length, 7);
  assert.equal(result.status, "CURRENT_HEAD_OBSERVATION_COLLECTED");
  assert.equal(result.mergeAllowed, false);
  assert.equal(result.issueClosureAllowed, false);
  assert.equal(result.repositoryRules.status, "NOT_VERIFIED");
  assert.equal(result.repositoryRules.requiredReviewCount, null);
  assert.equal(result.independentAgentReview, "SEPARATE_EVIDENCE_REQUIRED");
  assert.equal(result.pullRequestAfter.draft, true);
  assert.equal(result.baseReferenceBefore.object.sha, BASE);
  assert.equal(result.baseReferenceAfter.object.sha, BASE);
  assert.equal(result.baseCommit, BASE);
});

test("preserves actual review states without inventing Agent independence", async () => {
  const data = fixture();
  data.reviews.push({
    id: 21,
    commit_id: HEAD,
    state: "CHANGES_REQUESTED",
    user: { id: 11, login: "other-account" },
  });
  data.reviews.push({
    id: 22,
    commit_id: HEAD,
    state: "APPROVED",
    user: { id: 12, login: "third-account" },
  });
  const { result } = await collect(data);
  assert.deepEqual(result.reviewEvents, data.reviews);
  assert.equal(result.mergeAllowed, false);
  assert.equal(result.repositoryRules.requiredReviewCount, null);
});

test("retains failed check observations instead of asserting CI acceptance", async () => {
  const data = fixture();
  data.checks.check_runs[0].conclusion = "failure";
  const { result } = await collect(data);
  assert.equal(result.checkRuns[0].conclusion, "failure");
  assert.equal(result.mergeAllowed, false);
});

for (const [label, mutate, expected] of [
  [
    "unchanged PR base snapshots that lag the current base reference",
    d => {
      d.baseBefore.object.sha = "c".repeat(40);
      d.baseAfter.object.sha = "c".repeat(40);
    },
    /snapshot does not match the current base reference/,
  ],
  [
    "base reference advances while both PR snapshots remain stale",
    d => {
      d.baseAfter.object.sha = "c".repeat(40);
    },
    /snapshot does not match the current base reference/,
  ],
  [
    "wrong base reference name",
    d => {
      d.baseBefore.ref = "refs/heads/main";
    },
    /Unexpected base reference/,
  ],
  [
    "non-commit base reference",
    d => {
      d.baseBefore.object.type = "tag";
    },
    /Base reference is not a commit/,
  ],
  [
    "missing base reference commit",
    d => {
      delete d.baseBefore.object.sha;
    },
    /Missing base reference commit/,
  ],
  [
    "base reference read is unavailable",
    d => {
      d.statuses.baseAfter = 403;
    },
    /HTTP 403/,
  ],
  [
    "initial head mismatch",
    d => {
      d.before.head.sha = "c".repeat(40);
    },
    /head changed/,
  ],
  [
    "head changes after collection",
    d => {
      d.after.head.sha = "c".repeat(40);
    },
    /head changed/,
  ],
  [
    "base commit changes",
    d => {
      d.after.base.sha = "c".repeat(40);
    },
    /base commit changed/,
  ],
  [
    "base branch changes",
    d => {
      d.after.base.ref = "main";
    },
    /base branch changed/,
  ],
  [
    "PR closes during collection",
    d => {
      d.after.state = "closed";
    },
    /not open/,
  ],
  [
    "draft changes",
    d => {
      d.after.draft = false;
    },
    /draft state changed/,
  ],
  [
    "review pagination link",
    d => {
      d.headers.reviews = { link: '<https://api.github.com/next>; rel="next"' };
    },
    /pagination/,
  ],
  [
    "review page limit",
    d => {
      d.reviews = Array.from({ length: 100 }, (_, id) => ({ id: id + 1 }));
    },
    /pagination boundary/,
  ],
  [
    "check page limit",
    d => {
      d.checks.total_count = 100;
      d.checks.check_runs = Array.from({ length: 100 }, (_, id) => ({ id: id + 1 }));
    },
    /pagination boundary/,
  ],
  [
    "file page limit",
    d => {
      d.files = Array.from({ length: 100 }, (_, id) => ({ filename: "file-" + id }));
    },
    /pagination boundary/,
  ],
  [
    "incomplete check list",
    d => {
      d.checks.total_count = 2;
    },
    /Incomplete check-run list/,
  ],
  [
    "incomplete file list",
    d => {
      d.before.changed_files = 2;
    },
    /Incomplete changed-file list/,
  ],
  [
    "missing file list",
    d => {
      d.files = null;
    },
    /must be an array/,
  ],
  [
    "duplicate review IDs",
    d => {
      d.reviews.push(structuredClone(d.reviews[0]));
    },
    /duplicate record IDs/,
  ],
  [
    "duplicate check IDs",
    d => {
      d.checks.check_runs.push(structuredClone(d.checks.check_runs[0]));
      d.checks.total_count = 2;
    },
    /duplicate record IDs/,
  ],
  [
    "duplicate file paths",
    d => {
      d.files.push(structuredClone(d.files[0]));
      d.before.changed_files = 2;
    },
    /Duplicate changed-file paths/,
  ],
  [
    "check-run head mismatch",
    d => {
      d.checks.check_runs[0].head_sha = "c".repeat(40);
    },
    /Check-run head mismatch/,
  ],
  [
    "read access denied",
    d => {
      d.statuses.reviews = 403;
    },
    /HTTP 403/,
  ],
  [
    "redirect instead of API data",
    d => {
      d.statuses.files = 302;
    },
    /HTTP 302/,
  ],
]) {
  test("rejects " + label, async () => {
    const data = fixture();
    mutate(data);
    await assert.rejects(() => collect(data), expected);
  });
}

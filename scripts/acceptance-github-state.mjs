import assert from "node:assert/strict";

// Reuses the read-only collection responsibilities of PR56 collectGateInputs:
// b31498e3de12933485d3dc376029372d22a02540, scripts/verify-independent-review.mjs.
// This adapter records GitHub state. It does not infer independent Agent work,
// grant an account approval, or replace the repository's required review rules.
const SHA = /^[0-9a-f]{40}$/;
const PAGE_LIMIT = 100;

function positive(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function currentPullRequest(pull, expected) {
  assert.equal(pull.number, expected.pullNumber, "Unexpected pull request number");
  assert.equal(pull.state, "open", "Pull request is not open");
  assert.equal(pull.head?.sha, expected.headSha, "Pull request head changed");
  assert.match(pull.base?.sha ?? "", SHA, "Missing base commit");
  assert.equal(typeof pull.base?.ref, "string", "Missing base branch");
  assert(pull.base.ref.length > 0, "Missing base branch");
  assert(positive(pull.user?.id), "Missing PR author ID");
  assert.equal(typeof pull.user?.login, "string", "Missing PR author login");
  assert(pull.user.login.length > 0, "Missing PR author login");
  assert.equal(typeof pull.draft, "boolean", "Missing draft state");
  assert(
    Number.isSafeInteger(pull.changed_files) && pull.changed_files >= 0,
    "Missing changed-file count"
  );
}

function completeRows(value, label) {
  assert(Array.isArray(value), label + " must be an array");
  assert(value.length < PAGE_LIMIT, label + " reached the pagination boundary");
  return value;
}

function uniqueIds(rows, label) {
  assert(
    rows.every(row => positive(row?.id)),
    label + " has an invalid record ID"
  );
  assert.equal(
    new Set(rows.map(row => row.id)).size,
    rows.length,
    label + " has duplicate record IDs"
  );
}

/**
 * A bounded, read-only snapshot. Two PR and actual base-ref reads detect observed
 * drift, but they are not an atomic guarantee about later reviews or GitHub rules.
 * fetchImpl is an injectable transport for isolated tests; API origin is fixed.
 */
export async function collectAcceptanceGithubState({
  repository,
  pullNumber,
  headSha,
  token,
  fetchImpl = fetch,
}) {
  assert.match(
    repository ?? "",
    /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,
    "A repository name is required"
  );
  assert(positive(pullNumber), "A positive pull request number is required");
  assert.match(headSha ?? "", SHA, "An exact head commit is required");
  assert.equal(typeof token, "string", "A read-only token is required");
  assert(token.length > 0, "A read-only token is required");
  assert.equal(typeof fetchImpl, "function", "A transport is required");
  const root = "https://api.github.com/repos/" + repository;
  const expected = { pullNumber, headSha };
  const startedAt = new Date().toISOString();

  const request = async path => {
    const response = await fetchImpl(root + path, {
      headers: {
        accept: "application/vnd.github+json",
        authorization: "Bearer " + token,
        "x-github-api-version": "2022-11-28",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });
    assert(response.ok, "GitHub observation failed: HTTP " + response.status);
    assert(
      !/rel="next"/.test(response.headers.get("link") ?? ""),
      "GitHub observation requires pagination"
    );
    return response.json();
  };

  const readBaseReference = async pull => {
    const branch = pull.base.ref.split("/").map(encodeURIComponent).join("/");
    const reference = await request("/git/ref/heads/" + branch);
    assert.equal(reference.ref, "refs/heads/" + pull.base.ref, "Unexpected base reference");
    assert.equal(reference.object?.type, "commit", "Base reference is not a commit");
    assert.match(reference.object?.sha ?? "", SHA, "Missing base reference commit");
    assert.equal(
      reference.object.sha,
      pull.base.sha,
      "PR base snapshot does not match the current base reference"
    );
    return reference;
  };

  const before = await request("/pulls/" + pullNumber);
  currentPullRequest(before, expected);
  const baseReferenceBefore = await readBaseReference(before);
  const [reviewEvents, checkPage, changedFiles] = await Promise.all([
    request("/pulls/" + pullNumber + "/reviews?per_page=100"),
    request("/commits/" + headSha + "/check-runs?per_page=100"),
    request("/pulls/" + pullNumber + "/files?per_page=100"),
  ]);
  completeRows(reviewEvents, "Review events");
  const checkRuns = completeRows(checkPage.check_runs, "Check runs");
  completeRows(changedFiles, "Changed files");
  assert(
    Number.isSafeInteger(checkPage.total_count) && checkPage.total_count >= 0,
    "Missing check-run count"
  );
  assert.equal(checkPage.total_count, checkRuns.length, "Incomplete check-run list");
  assert.equal(before.changed_files, changedFiles.length, "Incomplete changed-file list");
  uniqueIds(reviewEvents, "Review events");
  uniqueIds(checkRuns, "Check runs");
  assert(
    checkRuns.every(run => run.head_sha === headSha),
    "Check-run head mismatch"
  );
  assert(
    changedFiles.every(file => typeof file?.filename === "string" && file.filename.length > 0),
    "Invalid changed-file path"
  );
  assert.equal(
    new Set(changedFiles.map(file => file.filename)).size,
    changedFiles.length,
    "Duplicate changed-file paths"
  );

  const after = await request("/pulls/" + pullNumber);
  currentPullRequest(after, expected);
  assert.equal(after.base.sha, before.base.sha, "Pull request base commit changed");
  assert.equal(after.base.ref, before.base.ref, "Pull request base branch changed");
  assert.equal(after.user.id, before.user.id, "Pull request author changed");
  assert.equal(after.user.login, before.user.login, "Pull request author login changed");
  assert.equal(after.draft, before.draft, "Pull request draft state changed");
  assert.equal(after.changed_files, before.changed_files, "Pull request file count changed");
  const baseReferenceAfter = await readBaseReference(after);
  assert.equal(
    baseReferenceAfter.object.sha,
    baseReferenceBefore.object.sha,
    "Current base reference changed during collection"
  );

  return {
    schemaVersion: 1,
    status: "CURRENT_HEAD_OBSERVATION_COLLECTED",
    repository,
    pullNumber,
    headCommit: headSha,
    baseCommit: baseReferenceAfter.object.sha,
    startedAt,
    completedAt: new Date().toISOString(),
    pullRequestBefore: before,
    pullRequestAfter: after,
    baseReferenceBefore,
    baseReferenceAfter,
    reviewEvents,
    checkRuns,
    changedFiles,
    repositoryRules: {
      status: "NOT_VERIFIED",
      requiredReviewCount: null,
      reason:
        "No required-review rules are inferred from observed reviews or from an unreadable rules API.",
    },
    independentAgentReview: "SEPARATE_EVIDENCE_REQUIRED",
    mergeAllowed: false,
    issueClosureAllowed: false,
    authority:
      "The merge operator must verify actual repository rules and independent Agent work separately, and refresh live state before any merge.",
  };
}

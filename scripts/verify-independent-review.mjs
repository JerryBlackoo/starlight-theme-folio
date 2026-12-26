import { readFile } from "node:fs/promises";

const HASH = /^[a-f0-9]{64}$/;
const UI_STAGES = new Set(["reference", "before", "after"]);
const REVIEW_DECISION_STATES = new Set(["APPROVED", "CHANGES_REQUESTED", "DISMISSED"]);

function isUiPath(path) {
  if (path.startsWith("src/")) return true;
  const packagePrefix = "packages/starlight-theme-folio/";
  if (!path.startsWith(packagePrefix)) return false;
  const packagePath = path.slice(packagePrefix.length);
  return !/^(?:package\.json|README(?:\.[^/]*)?|LICENSE(?:\.[^/]*)?|COPYING(?:\.[^/]*)?|docs\/)/i.test(packagePath);
}

function fail(errors, message) {
  errors.push(message);
}

function validHash(value) {
  return typeof value === "string" && HASH.test(value);
}

function latestReviewDecisions(reviews, headSha) {
  const ordered = [...reviews]
    .filter(
      review =>
        review?.commit_id === headSha &&
        review?.user?.id != null &&
        REVIEW_DECISION_STATES.has(review.state)
    )
    .sort((a, b) => String(a.submitted_at).localeCompare(String(b.submitted_at)));
  const latest = new Map();
  for (const review of ordered) latest.set(String(review.user.id), review);
  return [...latest.values()];
}

export function evaluateGate({ manifest, pullRequest, reviews, checkRuns, changedFiles }) {
  const errors = [];
  const headSha = pullRequest?.head?.sha;
  const author = pullRequest?.user;
  if (!headSha || !author?.id || !author?.login) fail(errors, "Pull request author and head SHA are required");
  if (pullRequest?.state !== "open") fail(errors, "Pull request must remain open during acceptance");

  if (!manifest || manifest.schema !== "folio.independent-review-evidence/v1") {
    fail(errors, "A versioned review evidence manifest is required");
  } else {
    if (typeof manifest.feature_id !== "string" || !/^F-\d{3}\.[a-z0-9-]+$/.test(manifest.feature_id)) {
      fail(errors, "A valid feature_id is required");
    }
    if (!["ui", "non_ui"].includes(manifest.evidence_kind)) fail(errors, "evidence_kind must be ui or non_ui");
    if (!Array.isArray(manifest.required_checks) || manifest.required_checks.length === 0) {
      fail(errors, "At least one required CI check must be named");
    }
    if (!Array.isArray(manifest.test_assertions) || manifest.test_assertions.length === 0) {
      fail(errors, "At least one verifiable feature assertion is required");
    } else {
      for (const [index, assertion] of manifest.test_assertions.entries()) {
        if (!assertion?.id || !assertion?.name || assertion?.result !== "passed") {
          fail(errors, `Test assertion ${index + 1} must have an id, name, and passed result`);
        }
      }
    }
    if (manifest.evidence_kind === "ui") {
      const captures = Array.isArray(manifest.captures) ? manifest.captures : [];
      const stages = new Set();
      for (const capture of captures) {
        if (UI_STAGES.has(capture?.stage)) stages.add(capture.stage);
        if (!capture?.evidence_id || !validHash(capture?.sha256) || !capture?.route
            || !capture?.viewport || !capture?.theme) {
          fail(errors, "Each UI capture needs an evidence id, SHA-256, route, viewport, and theme");
        }
      }
      for (const stage of UI_STAGES) if (!stages.has(stage)) fail(errors, `Missing ${stage} screenshot evidence`);
    } else if (manifest.evidence_kind === "non_ui") {
      if (!Array.isArray(manifest.evidence_artifacts) || manifest.evidence_artifacts.length === 0) {
        fail(errors, "Non-UI work needs a test or other verifiable evidence artifact");
      } else {
        for (const artifact of manifest.evidence_artifacts) {
          if (!artifact?.evidence_id || !validHash(artifact?.sha256)) {
            fail(errors, "Each non-UI evidence artifact needs an evidence id and SHA-256");
          }
        }
      }
    }
    if (Array.isArray(manifest.differences)) {
      for (const difference of manifest.differences) {
        if (difference?.resolution !== "resolved" || !difference?.resolution_note) {
          fail(errors, `Difference ${difference?.id ?? "(missing id)"} is unresolved`);
        }
      }
    }
    if (!Array.isArray(manifest.differences)) fail(errors, "differences must be an array, empty when no differences remain");
    if (!Array.isArray(manifest.blockers) || manifest.blockers.length) fail(errors, "Blockers must be recorded and empty for acceptance");
  }

  if (headSha && author?.id) {
    const latest = latestReviewDecisions(Array.isArray(reviews) ? reviews : [], headSha);
    const externalApproval = latest.some((review) =>
      review.state === "APPROVED" && String(review.user.id) !== String(author.id)
      && review.user.login !== author.login,
    );
    if (!externalApproval) fail(errors, "No independent approval exists for the current head SHA");
    if (latest.some((review) => review.state === "CHANGES_REQUESTED")) {
      fail(errors, "A reviewer still requests changes on the current head SHA");
    }
  }

  const runList = Array.isArray(checkRuns) ? checkRuns : [];
  for (const name of manifest?.required_checks ?? []) {
    const matching = runList.filter((run) => run.name === name && run.head_sha === headSha);
    if (matching.length !== 1) {
      fail(errors, `Required check ${name} must have exactly one result for the current head SHA`);
    } else if (matching[0].status !== "completed" || matching[0].conclusion !== "success") {
      fail(errors, `Required check ${name} did not succeed for the current head SHA`);
    }
  }

  if (Array.isArray(changedFiles) && changedFiles.some(isUiPath)
      && manifest?.evidence_kind !== "ui") {
    fail(errors, "UI changes require reference, before, and after screenshot evidence");
  }
  return { accepted: errors.length === 0, errors };
}

async function requestJson(url, token) {
  const response = await fetch(url, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${url}`);
  return response.json();
}

export async function collectGateInputs({ repository, pullNumber, headSha, token, apiUrl = "https://api.github.com", manifestPath }) {
  if (!repository || !pullNumber || !headSha || !token) throw new Error("repository, pull number, head SHA, and token are required");
  const root = `${apiUrl}/repos/${repository}`;
  const [pullRequest, reviews, checks, files, manifestText] = await Promise.all([
    requestJson(`${root}/pulls/${pullNumber}`, token),
    requestJson(`${root}/pulls/${pullNumber}/reviews?per_page=100`, token),
    requestJson(`${root}/commits/${headSha}/check-runs?per_page=100`, token),
    requestJson(`${root}/pulls/${pullNumber}/files?per_page=100`, token),
    readFile(manifestPath, "utf8"),
  ]);
  const manifest = JSON.parse(manifestText);
  if (pullRequest.head?.sha !== headSha) throw new Error("Pull request head changed while collecting review evidence");
  if (reviews.length === 100 || checks.check_runs.length === 100 || files.length === 100) {
    throw new Error("More than 100 API results need explicit pagination; refusing an incomplete review");
  }
  return { manifest, pullRequest, reviews, checkRuns: checks.check_runs, changedFiles: files.map((file) => file.filename) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const repository = process.env.GITHUB_REPOSITORY;
  const pullNumber = Number(process.env.PR_NUMBER);
  const headSha = process.env.PR_HEAD_SHA;
  const token = process.env.GITHUB_TOKEN;
  const manifestPath = process.env.REVIEW_MANIFEST_PATH ?? "docs/learning-site/review-evidence.json";
  try {
    const inputs = await collectGateInputs({ repository, pullNumber, headSha, token, manifestPath });
    const result = evaluateGate(inputs);
    if (!result.accepted) {
      for (const error of result.errors) console.error(`::error::${error}`);
      process.exitCode = 1;
    } else {
      console.log(`Independent review gate passed for ${inputs.manifest.feature_id} at ${headSha}.`);
      console.log("Synthetic evidence validates the gate only; it does not establish reference-site equivalence.");
    }
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}

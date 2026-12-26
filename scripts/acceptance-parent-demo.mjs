import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkedEvidence, DEPENDENCIES } from "./acceptance-gate.mjs";
import { collectAcceptanceGithubState } from "./acceptance-github-state.mjs";
import { evidenceFile } from "./visual-report.mjs";

export const PARENT = Object.freeze({
  repository: "JerryBlackoo/starlight-theme-folio",
  head: "5ddcf75ae142aec851d478121a8789b47d8fe6da",
  baseline: "1b0edab1281465f3447611346c4c3f2a26075373",
  artifactId: 17892953622,
  artifactName: "folio-report-51899940798-1",
  bytes: 43805140,
  sha256: "1fc02747f3df40390b1891b7511e5418988a7bfb7163b5460b44464e4d4ca511",
  reportSha256: "0f2c411c26b31ac7ff0dc71c8868cdbb40cd397b3e8d8b9e39655c3496a7ccf8",
  visualRun: 51899940798,
  staticRun: 51899940792,
  reviewComment: 8085216415,
});

const record = file => ({ path: file.path, bytes: file.bytes, sha256: file.sha256 });
const put = (root, name, value) => {
  const path = `acceptance/${name}`;
  writeFileSync(join(root, path), `${JSON.stringify(value, null, 2)}\n`, { flag: "wx" });
  return record(evidenceFile(root, path));
};
const json = (root, path) => JSON.parse(evidenceFile(root, path).data.toString("utf8"));

/** Reads the real parent artifact and API receipts; never invents a full acceptance. */
export function prepareParentPacket(root, api, implementationHead) {
  assert.match(implementationHead, /^[0-9a-f]{40}$/);
  mkdirSync(join(root, "acceptance"));
  if (api.artifact) put(root, "artifact-api.json", api.artifact);
  const report = evidenceFile(root, "report.json");
  assert.equal(report.sha256, PARENT.reportSha256);
  const final = JSON.parse(report.data.toString("utf8"));
  assert.equal(final.sourceCommit, PARENT.head);
  assert.equal(final.baselineCommit, PARENT.baseline);
  assert.equal(final.status, "SYNTHETIC_DETECTION_AND_REPAIR_PASS_REVIEW_PENDING");
  const ledger = json(root, "clean/ledger.json");
  const captures = ledger.phases.flatMap(phase =>
    phase.captures.map(capture => {
      const prefix = item => ({ ...item, path: `clean/${item.path}` });
      return {
        phase: phase.phase,
        project: capture.project,
        screenshot: prefix(capture.screenshot),
        metadata: prefix(capture.metadata),
        custody: prefix(capture.custody),
        trace: prefix(capture.trace),
      };
    })
  );
  assert.equal(api.githubState.status, "CURRENT_HEAD_OBSERVATION_COLLECTED");
  assert.equal(api.githubState.repository, PARENT.repository);
  assert.equal(api.githubState.pullNumber, 53);
  assert.equal(api.githubState.headCommit, PARENT.head);
  assert.equal(api.githubState.mergeAllowed, false);
  assert.equal(api.githubState.issueClosureAllowed, false);
  const githubState = put(root, "github-state.json", api.githubState);
  const reviewRecord = put(root, "review-comment.json", api.review);
  const ci = [
    {
      id: PARENT.visualRun,
      run: put(root, "visual-run.json", api.visualRun),
      jobs: put(root, "visual-jobs.json", api.visualJobs),
    },
    {
      id: PARENT.staticRun,
      run: put(root, "static-run.json", api.staticRun),
      jobs: put(root, "static-jobs.json", api.staticJobs),
    },
  ];
  const expected = {
    featureId: "F044.parent-contract",
    captureFeatureId: "F042.capture",
    headCommit: PARENT.head,
    baselineCommit: PARENT.baseline,
    authorAgent: "folio_frontend",
    reviewerAgent: "brushup_archive",
    reviewCommentId: PARENT.reviewComment,
    ci: [
      { id: PARENT.visualRun, job: "visual-report" },
      { id: PARENT.staticRun, job: "verify" },
    ],
  };
  const dependencies = DEPENDENCIES.map(id => {
    const dependency = api.dependencies[id];
    assert(dependency && dependency.issue);
    const merged = dependency.pr?.merged === true;
    const complete = dependency.issue.state === "closed" && merged;
    const receipt = put(root, `${id}-dependency.json`, {
      id,
      issueState: dependency.issue.state,
      pullRequestMerged: merged,
      mergeCommit: merged ? dependency.pr.merge_commit_sha : null,
      issueNumber: dependency.issue.number,
      pullRequestNumber: dependency.pr?.number ?? null,
    });
    return { id, status: complete ? "accepted" : "blocked", receipt };
  });
  const packet = {
    schemaVersion: 1,
    featureId: expected.featureId,
    headCommit: PARENT.head,
    baselineCommit: PARENT.baseline,
    authorAgent: expected.authorAgent,
    reference: {
      status: "blocked",
      receipt: put(root, "reference-status.json", {
        featureId: expected.featureId,
        status: "blocked",
        reason:
          "The original-reference viewport and interaction matrix remains incomplete. A synthetic baseline does not replace private reference acceptance.",
      }),
    },
    captures,
    comparisons: final.features[0].repairs,
    ci,
    review: {
      reviewerAgent: expected.reviewerAgent,
      headCommit: PARENT.head,
      decision: "scoped-only",
      assertionsReviewed: true,
      unresolvedDifferences: [],
      viewedImages: captures.map(capture => ({
        identity: `${capture.phase}/${capture.project}`,
        path: capture.screenshot.path,
        sha256: capture.screenshot.sha256,
      })),
      receipt: reviewRecord,
    },
    dependencies,
  };
  for (const capture of captures)
    for (const key of ["screenshot", "metadata", "custody", "trace"])
      checkedEvidence(root, capture[key]);
  put(root, "context.json", expected);
  put(root, "packet.json", packet);
  put(root, "provenance.json", {
    implementationHead,
    evidenceSourceHead: PARENT.head,
    artifact: PARENT,
    githubState,
    newBrowserRun: false,
    newScreenshot: false,
    reviewerIdentity:
      "Operator-confirmed collaboration identity; GitHub actor alone does not distinguish agents sharing a connector.",
    scope:
      "Re-check immutable real parent evidence and demonstrate rejection of its remaining acceptance blockers.",
  });
  return { packet, expected };
}

async function github(path, raw = false) {
  assert(process.env.GH_TOKEN, "A read-only Actions token is required");
  const response = await fetch(`https://api.github.com/repos/${PARENT.repository}/${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  if (raw) return response;
  assert(response.ok, `GitHub metadata request failed: ${response.status}`);
  return response.json();
}

async function fetchParent(root) {
  mkdirSync(root);
  const artifact = await github(`actions/artifacts/${PARENT.artifactId}`);
  assert.equal(artifact.id, PARENT.artifactId);
  assert.equal(artifact.name, PARENT.artifactName);
  assert.equal(artifact.size_in_bytes, PARENT.bytes);
  assert.equal(artifact.digest, `sha256:${PARENT.sha256}`);
  assert.equal(artifact.expired, false, "Expired evidence cannot be substituted");
  assert.equal(artifact.workflow_run.id, PARENT.visualRun);
  assert.equal(artifact.workflow_run.head_sha, PARENT.head);
  const redirect = await github(`actions/artifacts/${PARENT.artifactId}/zip`, true);
  assert.equal(redirect.status, 302);
  const location = new URL(redirect.headers.get("location"));
  assert.equal(location.protocol, "https:");
  // The temporary archive request carries no GitHub Authorization header.
  const download = await fetch(location, { signal: AbortSignal.timeout(60000) });
  assert(download.ok, `Artifact download failed: ${download.status}`);
  const data = Buffer.from(await download.arrayBuffer());
  assert.equal(data.length, PARENT.bytes);
  assert.equal(createHash("sha256").update(data).digest("hex"), PARENT.sha256);
  const archive = join(root, "parent-artifact.zip");
  writeFileSync(archive, data, { flag: "wx" });
  const extract = spawnSync(
    "python3",
    [
      "-c",
      [
        "import pathlib,stat,sys,zipfile",
        "root=pathlib.Path(sys.argv[2])",
        "with zipfile.ZipFile(sys.argv[1]) as z:",
        " assert z.testzip() is None",
        " names=z.namelist();assert len(names)==len(set(names))==316",
        " assert sum(i.file_size for i in z.infolist())<100_000_000",
        " for i in z.infolist():",
        "  p=pathlib.PurePosixPath(i.filename)",
        "  assert not p.is_absolute() and '..' not in p.parts and not stat.S_ISLNK(i.external_attr>>16)",
        "  assert not (root/i.filename).exists()",
        " z.extractall(root)",
      ].join("\n"),
      archive,
      root,
    ],
    { encoding: "utf8" }
  );
  assert.equal(extract.status, 0, extract.stderr || "Artifact extraction failed");
  const [visualRun, visualJobs, staticRun, staticJobs, review] = await Promise.all([
    github(`actions/runs/${PARENT.visualRun}`),
    github(`actions/runs/${PARENT.visualRun}/jobs?per_page=100`),
    github(`actions/runs/${PARENT.staticRun}`),
    github(`actions/runs/${PARENT.staticRun}/jobs?per_page=100`),
    github(`issues/comments/${PARENT.reviewComment}`),
  ]);
  const mappings = {
    F001: [2, 46],
    F003: [4, null],
    F041: [42, 48],
    F042: [43, 51],
    F043: [44, 53],
  };
  const dependencies = {};
  for (const [id, [issue, pr]] of Object.entries(mappings))
    dependencies[id] = {
      issue: await github(`issues/${issue}`),
      pr: pr ? await github(`pulls/${pr}`) : null,
    };
  const githubState = await collectAcceptanceGithubState({
    repository: PARENT.repository,
    pullNumber: 53,
    headSha: PARENT.head,
    token: process.env.GH_TOKEN,
  });
  return {
    artifact,
    visualRun,
    visualJobs,
    staticRun,
    staticJobs,
    review,
    dependencies,
    githubState,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [rootValue, implementationHead] = process.argv.slice(2);
  assert(
    rootValue && implementationHead,
    "Usage: acceptance-parent-demo NEW_ROOT IMPLEMENTATION_HEAD"
  );
  const root = resolve(rootValue);
  const api = await fetchParent(root);
  prepareParentPacket(root, api, implementationHead);
  const script = fileURLToPath(new URL("./acceptance-gate.mjs", import.meta.url));
  const result = spawnSync(
    process.execPath,
    [
      script,
      root,
      join(root, "acceptance/packet.json"),
      join(root, "acceptance/context.json"),
      join(root, "acceptance/result.json"),
    ],
    { encoding: "utf8" }
  );
  put(root, "gate-process.json", {
    exitCode: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  });
  assert.equal(result.status, 1, "The real parent must remain blocked");
  const decision = json(root, "acceptance/result.json");
  assert.equal(decision.status, "BLOCKED");
  assert.deepEqual(decision.blockers.map(row => row.code).sort(), [
    "dependencies",
    "independent-review",
    "reference",
  ]);
  assert.equal(decision.checkedCaptures, 12);
  assert.equal(decision.mergeAllowed, false);
  assert.equal(decision.issueClosureAllowed, false);
  put(root, "demonstration.json", {
    status: "EXPECTED_REAL_PARENT_REJECTION_CONFIRMED",
    gateExitCode: 1,
    actualMergeAcceptance: false,
    actualIssueClosure: false,
    checkedCaptures: 12,
    newBrowserRun: false,
    newScreenshot: false,
    blockers: decision.blockers,
  });
  process.stdout.write(
    "Expected rejection demonstrated. Real parent acceptance remains BLOCKED.\n"
  );
}

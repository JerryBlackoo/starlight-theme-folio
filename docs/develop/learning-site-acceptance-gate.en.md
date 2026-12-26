# Independent acceptance and merge gates for the learning site

English | [中文](learning-site-acceptance-gate.md)

## Scope and prerequisites

This facility implements the T-044 rejection contract for F-044 and adds per-feature execution and independent review requirements to `AGENTS.md` and the PR template. It depends on [F-041 browser facilities](learning-site-browser-tests.en.md), [F-042 three-stage evidence](learning-site-visual-evidence.en.md), and [F-043 difference reports](learning-site-visual-reports.en.md). This work package changes engineering gates only, with no application, theme, content, capture-helper, or dependency changes.

F-001 reference investigation, F-003 complete visual and interaction baselines, parent PRs, and full F-044 acceptance remain prerequisites. Inaccessible references, failed screenshots, and unverified rights stay visible blockers. Synthetic pages, compilation, or matching image hashes cannot replace them. Partial implementation does not close Issues or release parent dependencies.

## Per-feature workflow

Before each feature, check source, Issue, plan, and prerequisites. Operate the permitted reference function and record viewport, theme, steps, and private reference images. Preserve the corresponding implementation before the change. Immediately after the feature, start the site in an independent cloud environment, perform the applicable real browser operations and assertions, retain after images and traces, inspect whole images, explain differences, repair, and repeat before starting another feature.

An independent Agent must inspect actual originals and assertions, verify the exact commit, environment, real CI, and unresolved findings, and rerun when necessary. Non-UI work identifies applicable pages, reused evidence, and why it takes no new screenshot. Shared captures retain their original identity and cannot be counted as fresh operations. Verify the actual merged result before closing an Issue.

## Inputs to the mechanical checks

`scripts/acceptance-gate.mjs` receives an evidence root, a per-feature packet, context established by the merge operator, and a result path that does not exist yet. The context fixes the feature and capture identifiers, baseline and candidate commits, implementing and reviewing Agents, review comment ID, and required CI identities. These expectations must not be inferred automatically from the packet being checked.

| Input | Mechanical check |
| --- | --- |
| Feature and source | Feature identifier, candidate, and baseline exactly match operator context |
| Originals and metadata | Complete reference / before / after stages and four desktop / mobile, light / dark projects; matching paths, nonempty bytes, SHA256, PNG header, viewport, theme, and source commit |
| Functional assertions and trace | All seven F-042 operation assertions are present and pass; trace identity and ZIP header exist |
| Difference reports | Three pairings cover four projects; originals and traces bind the same captures; zero pixels, unchanged dimensions, passing assertions, unchanged policy |
| CI receipts | Fixed runs/jobs at the candidate, completed successfully, with a nonzero actual runner and nonempty successful steps |
| Independent review | Reviewer differs from implementer and matches operator context; every original at the same commit is listed, assertions were read, unresolved differences are empty, and full acceptance exists |
| Reference and dependencies | Private reference access and rights are recorded; required Issues are closed and corresponding PRs actually merged with merge commits |

File checks reuse F-043 real-path and symlink rejection. Missing or empty files, changed bytes, escaped paths, and symlinks cannot pass. PNG / ZIP headers are mechanical integrity checks only; they do not establish meaningful page content, trace operations, or reviewer identity. Independent image and original-record inspection remains necessary.

## Status and approval boundaries

Any blocker produces `BLOCKED` and exit code `1`. With no detected mechanical gap, the status is only `MECHANICAL_CHECKS_PASS_AUTHORITY_REVIEW_REQUIRED`. Both states always include `mergeAllowed: false` and `issueClosureAllowed: false`. The script has no merge or Issue-closing API.

Hashes establish byte identity, not signatures, authentication, or independent work. Different Agents may share a GitHub connector account. The operator must confirm their independence from actual collaboration, not an account name, a self-filled packet label, or a test fixture. CI receipts must come from a trusted read-only GitHub retrieval process; author-written success fields are not server facts.

The PR template requires each feature's reference / before / after, operations, assertions, differences, failures, independent review, exact commit, and unmet dependencies. Exceptions retain their concrete reason and scope; unaccepted items remain blocked. A passing mechanical demonstration does not approve a feature, parent PR, or whole Issue.

## Current GitHub state collection

`acceptance-github-state.mjs` reuses and consolidates the read-only collection responsibilities of PR #56 at `b31498e3de12933485d3dc376029372d22a02540` within the same demonstration workflow. It reads the PR and its actual base branch `git/ref/heads` reference before and after collecting review events, check runs, and changed files. The reference name, commit type, and SHA must match each corresponding PR snapshot, and both reference reads must agree. Even two identical old `base.sha` values are rejected when the actual base branch has advanced. A changed head, base, open state, or file count fails the demonstration. A next-page link, the one-hundred-row page boundary, a count mismatch, or duplicate identities rejects an incomplete observation rather than treating missing records as empty.

The parent demonstration observes PR #53 and its fixed evidence commit, separately from the current implementation commit. A new `github-state.json` receipt and its byte identity enter the provenance; original images, assertions, difference policy, and the three expected blockers stay unchanged. The workflow adds only `checks: read` for check-run observations; it does not change repository permission settings.

`CURRENT_HEAD_OBSERVATION_COLLECTED` means only that this bounded observation is complete. Failed CI and review opinions remain in the raw records. Account approval, actual independent Agent work, and repository required-review rules are separate evidence. The collector does not infer an approval count: rules remain `NOT_VERIFIED` and the required count is `null`. An unreadable rules API does not mean no rules exist. Mechanical results still grant no merge or closure authority. The operator must verify actual rules and collaboration, and refresh live state before merging. Two PR and base-reference reads cannot guarantee that later reviews or branch state will not change.

## Real rejection of the fixed parent artifact

`scripts/acceptance-parent-demo.mjs` reads the existing real F-043 artifact into a fresh exclusive directory and fetches actual GitHub CI, independent-comment, and dependency state. It does not reopen a page or take a screenshot. Its applicable page is the original synthetic reading page, retaining `F042.capture`. The workflow separately checks that this PR has not changed application, fixture, font, capture-helper, or dependency inputs. Parent evidence must not be presented as a new browser run.

| Fixed identity | Value |
| --- | --- |
| Parent candidate | `5ddcf75ae142aec851d478121a8789b47d8fe6da` |
| Parent baseline | `1b0edab1281465f3447611346c4c3f2a26075373` |
| Visual / static runs | `51899940798` / `51899940792` |
| Artifact | `17892953622`, `43,805,140` bytes |
| ZIP SHA256 | `1fc02747f3df40390b1891b7511e5418988a7bfb7163b5460b44464e4d4ca511` |
| Independent original-image comment | `8085216415`, limited to its stated synthetic diagnostic scope |

Download first checks GitHub artifact identity and digest, then actual ZIP bytes, CRC, member paths, and extraction limits. Temporary download URLs are not printed, and the redirected download carries no GitHub authorization header. Expired or missing artifacts fail without substituting another run.

The demonstration rechecks twelve real clean captures across three stages, three groups of zero-difference reports, and actual successful CI. The reference matrix remains incomplete, the original review is scoped, and dependencies remain incomplete. Therefore the real acceptance subprocess must reject with exit code `1`, retaining `reference`, `independent-review`, and `dependencies` blockers. The outer demonstration only checks that this rejection occurred honestly; its CI success does not mean the inner acceptance passed. Additional technical errors, changed evidence, or missing images fail the demonstration itself.

## Contract tests and independent cloud execution

Node unit tests use explicitly synthetic receipts, solid-color PNGs, and trace-header objects to test data contracts. They are not browser or human-review evidence. The positive case still cannot authorize merge; negative cases cover the following.

| Rejected sample | Expected result |
| --- | --- |
| Missing screenshot, matrix entry, trace, or matching hash | `BLOCKED` |
| Missing/failed functional assertion or wrong source commit | `BLOCKED` |
| Self-review, stale review, omitted originals, or scoped-only review | `BLOCKED` |
| Failed/incomplete/stale CI, runner zero, no steps, or skipped step | `BLOCKED` |
| Changed pixels/dimensions, zero pixels with failed assertion, or relaxed policy | `BLOCKED` |
| Blocked or synthetic-only reference, unmet dependency, or unmerged parent PR | `BLOCKED` |

Run these commands only in an independent cloud checkout. The real demonstration uses the workflow's read-only `GH_TOKEN`, without user devices or local services.

```bash
node --test tests/verification/acceptance-gate.test.mjs tests/verification/acceptance-github-state.test.mjs
node scripts/acceptance-gate.mjs "$EVIDENCE_ROOT" "$PACKET" "$OPERATOR_CONTEXT" "$NEW_RESULT"
node scripts/acceptance-parent-demo.mjs "$FRESH_ROOT" "$IMPLEMENTATION_SHA"
```

`.github/workflows/acceptance-contracts.yml` checks out the exact implementation commit, verifies unchanged application inputs, runs the original F-042 / F-043 and new contract tests, then exercises the actual parent-evidence rejection. Uploaded receipts include original CI/comment responses, packet, operator context, actual rejection exit code, blockers, and both implementation and evidence-source commits. Public output contains only synthetic-page evidence and redacted status, never reference domains, private text, or original reference images.

## Independent review and rollback

The reviewer should verify the actual candidate diff and identity, repeat negatives, inspect real GitHub receipts, parent-artifact hash, twelve originals and assertions, inner exit code `1`, and retained blockers. Test-fixture success receipts are not actual server responses, and implementation and evidence-source commits must stay distinct.

Only after real functional acceptance, current CI, independent review, and prerequisites are satisfied does the merge operator separately confirm and perform GitHub actions. Rollback removes the new gate scripts, tests, workflow, documentation, and template/rule additions. Preserve F-041–043, the original application, and published failures, evidence, and reviews.

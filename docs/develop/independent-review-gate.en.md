# F-044 independent acceptance gate

English | [中文](independent-review-gate.md)

This gate binds acceptance to the current head of an open pull request. It requires a GitHub account other than the PR author to approve that exact head and requires every CI check named in the manifest to succeed on that same commit. A stale approval, author self-review, pending or failed check, missing evidence, unresolved difference, or remaining blocker causes rejection.

## Evidence manifest

The manifest is `docs/learning-site/review-evidence.json`, using schema `folio.independent-review-evidence/v1`. Every item records `feature_id`, `evidence_kind`, `required_checks`, `test_assertions`, `differences`, and `blockers`.

- A UI feature must provide three separately identified private captures: `reference`, `before`, and `after`. Each entry includes an evidence ID, SHA-256, relative route, viewport, and theme. The independent reviewer must inspect the actual images. The schema validates that the record exists and has the required fields; a synthetic page never counts as evidence of the original site.
- Non-UI engineering work must not invent screenshots. It must provide passing, reproducible assertions and at least one test evidence artifact with a SHA-256.
- Every listed difference must have `resolution: "resolved"` and a resolution note. An unresolved difference belongs in `blockers` and keeps the gate closed.
- Reviewer identity, PR author, current head, and check-run status come from the GitHub API rather than self-reported manifest fields. Approval must match the exact current head.

Screenshots and evidence containing real site content stay in private evidence storage. The public repository may hold synthetic or redacted samples, evidence IDs, and hashes. A hash cannot prove screenshot authenticity or visual equivalence; the reviewer must still inspect the actual images and test results.

## Run and review

```sh
node --test tests/verification/independent-review-gate.test.mjs
```

GitHub Actions runs the validator when a PR changes or a new review is submitted. Run ordinary CI first, then ask an independent reviewer to inspect the evidence for the current head and approve it. An approval on an older commit does not release a newer head. The gate reports acceptance or specific rejection reasons; it never merges a PR or closes an issue.

The current test manifest uses synthetic data to prove the rejection rules. It does not claim that BrushUP has been reproduced or satisfy a real-page screenshot comparison.

## Rollback

Revert the F-044 workflow, validator, tests, and documentation together. No theme UI, data, or user records are changed.

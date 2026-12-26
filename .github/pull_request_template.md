## Summary and scope

<!-- Explain the concrete problem, change, and resulting behavior. -->

Refs #

<!-- Use a closing keyword only after the entire Issue has independent acceptance. -->

- Exact candidate commit:
- Base commit and parent PRs:
- Feature IDs and acceptance criteria:
- Remaining dependencies or blockers:

## Type

- [ ] Bug fix
- [ ] Feature
- [ ] Documentation
- [ ] Documentation translation
- [ ] Build or tooling
- [ ] Refactor with no behaviour change

## Per-feature evidence

<!-- Complete each feature before starting the next one. Keep real/private reference images private. -->

| Feature ID | Reference evidence / blocker | Before and after originals | Actual operations and assertions | Difference and repair result |
| --- | --- | --- | --- | --- |
| | | | | |

Record viewport, theme, browser/environment, exact source commit, original paths and SHA256, trace, and artifact/run identities. Explain shared captures. For non-UI work, identify applicable page evidence and why no new screenshot was taken. A missing capture or failed reference access stays blocked.

## Verification

Paste actual commands, results, CI URLs, candidate identities, and retained failures. Compilation is not browser verification.

```text
bun run format:check
bun run lint
bun run check
bun run check:docs
npm pack --dry-run  # package directory
bun run build
```

- Actual browser tests, assertions, originals, and trace:
- Immutable artifact identity and complete-image review:
- Failed attempts and subsequent fix/rerun:
- Checks not run and their effect on acceptance:

## Independent review and merge decision

- Implementing Agent:
- Independent Agent and fixed commit reviewed:
- Actual review comment/receipt and image/assertion findings:
- CI and dependency status rechecked by merge operator:
- Unresolved differences, limitations, and rollback:

<!-- Verify Agent independence from real collaboration, not a self-filled label or shared GitHub username. -->
<!-- Mechanical checks never authorize merge or Issue closure. Parent and reference blockers remain gates. -->

## Checklist

- [ ] One module per PR; no unrelated refactors, formatting, or dependency bumps.
- [ ] Commits follow Conventional Commits and are split by module.
- [ ] Documentation pairs (`foo.md`, `foo.en.md`, `foo.i18n.yaml`) are updated in this PR.
- [ ] Public options, CSS variables, storage keys, or routes are documented in `docs/reference/`.
- [ ] No private content, credentials, or unlicensed assets.
- [ ] Each feature has actual operations, assertions, original images, and before/after review, or an explicit non-UI applicability record.
- [ ] Independent reviewer inspected the actual images and assertions at this exact commit.
- [ ] Missing evidence, failed CI, self-review, unresolved differences, and unmet dependencies remain blocked.
- [ ] All applicable acceptance gates passed before merge; actual merged result is required before Issue closure.

## Notes for reviewers

<!-- Tradeoffs, follow-ups, or parts you want a second opinion on. -->

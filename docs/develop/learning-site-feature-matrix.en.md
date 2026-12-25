# F-001 feature baseline matrix (partial)

English | [中文](learning-site-feature-matrix.md)

Status: `REFERENCE_PARTIAL`. This matrix records only verifiable desktop observations on the reference side and features still requiring verification. Project implementation, mobile behavior, before/after screenshot comparisons, and independent acceptance remain incomplete. This document is not sufficient to close the issue.

Repository baseline: `main@c344c50cd7b2c18b60886414b2be22f6b651b6b6`. Reference observations took place at approximately 00:10–00:13 on December 26, 2026 (UTC+8). The document viewport measured 1363 × 936 CSS px in the final browser observation. Earlier pages shared the same browser session but were not individually measured. Neither a physical mobile device nor a simulated mobile viewport was used.

## Status legend

- `OBSERVED_UI`: Visually observed an entry point or control only.
- `OBSERVED_INTERACTION`: Performed a read-only interaction on the reference site and observed the expected state.
- `OBSERVED_EMPTY_FIXTURE`: Observed only the empty-data state.
- `OBSERVED_INTERACTION_EMPTY_FIXTURE`: Performed a read-only interaction but covered only the empty-data state.
- `LINK_OR_INDEX_ONLY`: Evidence is limited to a visible link or public web index; the corresponding function was not exercised.
- `NOT_TESTED`: No actual verification in this pass.
- All rows remain `NOT_TESTED` for local implementation and independent acceptance.

## Reference-side feature matrix

| Feature scope | Relative route or route template | Reference status | Actual observation and minimum follow-up assertion | Evidence ID |
| --- | --- | --- | --- | --- |
| Home navigation | `/` | OBSERVED_UI | Observed entries for posts, categories, mistakes, search, and archives; still need to verify that each destination is reachable and check responsive navigation. | F001-REF-01 |
| Keyword search | `/search/?q={query}` | OBSERVED_INTERACTION | Entered a live query; the query parameter changed and the dynamic result summary appeared. Filter and load-more controls were visible; filtering, pagination, and mathematical equivalence search still need testing. | F001-REF-02 |
| Mistakes overview and empty state | `/mistakes/` | OBSERVED_EMPTY_FIXTURE | The zero-item test context displayed an empty state and view switcher; nonempty behavior, type filters, and persistence must be verified using synthetic mistakes. | F001-REF-03 |
| Filter mistakes by document | `/mistakes/docs` | OBSERVED_INTERACTION_EMPTY_FIXTURE | Switched views; the route and selected state matched, with an empty result. Verify grouping and deduplication using synthetic mistakes. | F001-REF-04 |
| Appearance and reading settings | Same-page popover | OBSERVED_INTERACTION | Opened the settings popover and observed several theme and reading layout options. No option was changed; application, reload persistence, keyboard controls, and layout still need verification. | F001-REF-05 |
| Date archive | `/archives/` | LINK_OR_INDEX_ONLY | Entry point and public index exist; date filtering, grouping, and pagination have not been exercised. | F001-REF-06 |
| Categories and topic listings | `/categories/{scope}/{topic}/` | LINK_OR_INDEX_ONLY | Some routes appear in the public web index; the full hierarchy, expansion, and filtering still need verification. | F001-REF-07 |
| Post details and practice entry | `/posts/{article}/` | LINK_OR_INDEX_ONLY | Candidate reading and answer-display entry points were confirmed only; no actual answer flow was submitted or checked. | F001-REF-08 |
| Tags and posts list | `/tags/`, `/posts/` | LINK_OR_INDEX_ONLY | Entry points were visible, but grouping, ordering, tag intersection filtering, and pagination were not exercised. | F001-REF-01 |
| Grading, mistake sets, notes, learning records | To be verified | NOT_TESTED | Verify selection, submission, state changes, restart, and data recovery with synthetic data in an authorized isolated environment. | — |
| Specialty workspaces and advanced learning applications | To be verified | NOT_TESTED | Verify the actual routes, feature contracts, data sources, and accessibility. Do not present new features as existing reference features. | — |
| Formula rendering, attachments, printing, shortcuts, dark and mobile layouts | To be verified | NOT_TESTED | Establish the actual supported scope, then verify it across devices and accessibility scenarios with local synthetic data. | — |

## Evidence custody

This document cites only evidence IDs that do not include the reference origin. The navigation and appearance controls were visually inspected in cropped screenshots from the reference browser, but no independently persisted image with a locked hash is available yet, so these observations cannot satisfy the final visual gate. Absolute addresses, reference screenshots, and session evidence may be used only in lawful, access-restricted evidence channels; the public repository must not contain the reference origin, private question text, original images, or credentials. Public visual baselines must use synthetic data or authorized, properly redacted screenshots.

## Remaining gates

1. Complete actual interaction steps, expected states, permissions, times, and viewport records for every proposed reference feature.
2. Explicitly mark unconfirmed features as awaiting verification or proposed additions instead of inventing reference-side support.
3. For real frontend changes, retain reference, local before, and local after screenshots plus per-feature assertions. Retain any original evidence needing preservation in a controlled private evidence space.
4. Cover phone, tablet, and desktop; identify physical devices and simulated viewports separately. Do not mark untested cases as passed.
5. An independent agent must review the implementation and evidence before the corresponding issue can be merged and closed.

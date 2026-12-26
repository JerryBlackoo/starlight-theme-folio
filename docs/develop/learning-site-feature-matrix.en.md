# F-001 feature baseline matrix (partial)

English | [中文](learning-site-feature-matrix.md)

Status: `REFERENCE_PARTIAL`. The matrix separates earlier desktop observations, public index entries and proposed tests. Project implementation, mobile behavior, before/after screenshot comparisons, and independent acceptance remain incomplete. This document is not sufficient to close the issue.

Repository baseline: `main@c344c50cd7b2c18b60886414b2be22f6b651b6b6`. Reference observations took place at approximately 00:10–00:13 on December 26, 2026 (UTC+8). The document viewport measured 1363 × 936 CSS px in the final browser observation. Earlier pages shared the same browser session but were not individually measured. Neither a physical mobile device nor a simulated mobile viewport was used.

## Status legend

- `OBSERVED_UI`: Visually observed an entry point or control only.
- `OBSERVED_INTERACTION`: Performed a reference interaction and observed the expected state. This pass changed cloud-browser appearance settings only, restored the original value and submitted no learning records.
- `OBSERVED_EMPTY_FIXTURE`: Observed only the empty-data state.
- `OBSERVED_INTERACTION_EMPTY_FIXTURE`: Performed a read-only interaction but covered only the empty-data state.
- `LINK_OR_INDEX_ONLY`: Evidence is limited to a visible link or public web index; the corresponding function was not exercised.
- `NOT_TESTED`: No actual verification in this pass.
- All rows remain `NOT_TESTED` for local implementation and independent acceptance.

## Reading the evidence

Each `feature_id` starts with its plan ID. For example, `F-012.header` links to Issue #13 and inherits test `T-012`. Each action needs its own assertion and captures. A row gives a test entry and expected checks. It does not certify every action listed in that row. A dash means reference evidence is missing. Entries without a verified route name a proposed test setup. Routes with braces are templates. Engineering entries describe project requirements only. A fallback leaves the original acceptance gate open.

- `F001-REF-01` through `F001-REF-08` are prior observations from the desktop session above. They have no independently verifiable screenshot hashes.
- Public index review on 2026-12-26 at approximately 09:41–09:43 (UTC+8) used page text only. The indexed versions may differ. It provides no device, theme, visual or interaction results.
- `IDX-01` covers the beginning and end of `/` and the reader settings text. Navigation entries vary by page and version. Verify header and footer placement in a browser.
- `IDX-02` covers the separate indexes at `/posts/`, `/tags/`, `/archives/`, `/categories/` and `/search/`. Counts may differ between captures. Use the current manifest for local totals.
- `IDX-03` uses the study link from `/posts/graduate-entrance/english/word-atlas-guide/`. `IDX-04` uses the speech workspace instructions at the route below. Neither confirms runtime behavior or permits copying materials.

## Cloud desktop interaction evidence

Actual observations ran on December 26, 2026 at 10:09–10:11 (UTC+8) in an independent cloud browser with a 1363 × 936 CSS px viewport. These are reference observations, not acceptance of the Fork implementation; phone, tablet and other viewports remain untested. Captures stay in private evidence storage; the public table contains opaque IDs and SHA-256 hashes. Each stable capture is a 344 × 751 px settings-panel crop without question text or learning records.

| Evidence | Relative route | Action and visible assertion | Screenshot SHA-256 |
| --- | --- | --- | --- |
| `F001-CLOUD-01` | `/` | Click green; selection is true and root `data-theme=green`. | `aa48f7040b0644003c6d9c53f6f8256ab01cd0954325c7ebc797a3ccb8278322` |
| `F001-CLOUD-02` | `/` | Click cream; selection is true and the reference root actually has `data-theme=light`. This does not verify the Fork's `cream` contract. | `222a38d72f07b60cc6d85b97120dee761c1833a950b4b7e48b6bf67d947cac96` |
| `F001-CLOUD-03` | `/` | Click dark and inspect the stable view; selection is true and root `data-theme=dark`. Dark remains after reload and after clicking Posts to enter `/posts/`. | `acd4c5b86b133df0bb8645be1a4f2d693932f13fec090a2501d02e5b2eace71d` |
| `F001-CLOUD-04` | `/posts/` | Restore gray; selection is true and root `data-theme=gray`. Pressing `Esc` then hides the dialog and returns focus to the appearance trigger. | `d5fe288c563ce78aac3c985f07c927f4a58cd2000580fecb1ddf00cce119994c` |

Two initial images were rejected as visual evidence: the gray crop was offset, and the dark capture was distorted during the theme transition. Failure records were retained; panel bounds were measured and stable captures inspected before continuing. Waiting for `/posts` without a trailing slash timed out, after which the actual `/posts/` destination was verified. This corrected a test expectation, not a navigation failure. Reload and navigation for each other color, popover exclusion, touch, every breakpoint and local before/after comparisons remain untested.

## Home, navigation and search

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-011.home`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/12) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | Check the introduction, category cards and recent updates. Follow links and reconcile document, category and question counts against the dataset version. | Count questions and occurrences separately using a synthetic manifest with repeats. |
| [`F-012.header`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_INTERACTION` | F001-REF-01 + IDX-01 + F001-CLOUD-03 | This pass clicked the desktop Posts header link, reached `/posts/` and preserved dark mode. Individual categories, mistakes and search clicks plus focus checks remain pending. | If a link is hidden, record viewport and menu state and check its route separately. |
| [`F-012.footer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | Open tags and archives from the footer and go back. Check where these links actually appear. | If layout changes, record the new position per device and retain the previous index observation. |
| [`F-012.drawer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `NOT_TESTED` | — | Open the mobile menu, navigate, reopen and close with `Esc` and check focus returns to the trigger. | Label emulated viewports and leave physical touch tests pending. |
| [`F-013.tree`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/14) | `/categories/` | `LINK_OR_INDEX_ONLY` | F001-REF-07 + IDX-02 | Navigate from the category index to `/categories/{scope}/{topic}/`. Check breadcrumbs, cards and distinct counts at each level. | Check omissions with nested, empty, cross-listed and uncategorized fixtures. |
| [`F-014.posts`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/posts/` | `OBSERVED_UI` | F001-REF-01 + IDX-02 + F001-CLOUD-03 | This pass entered Posts from the desktop header and observed the listing entry and sidebar. Pagination, reload, back navigation, ordering, duplicates and page size remain untested. | Use synthetic pages with ties and undated entries. |
| [`F-014.tags`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/tags/` | `LINK_OR_INDEX_ONLY` | IDX-02 | Choose a tag. Check the list, count and filter after going back. Multi-tag filtering is unconfirmed. | Test overlapping tags and empty results. Track multi-tag filters as proposed if absent. |
| [`F-014.archives`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/archives/` | `LINK_OR_INDEX_ONLY` | F001-REF-06 + IDX-02 | Inspect date groups, open an article and determine whether date filters and pagination exist. | Separate undated entries in synthetic archives and leave unknown rules open. |
| [`F-030.shortcut`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | Check the `Ctrl+K` hint. Press the keys and verify search focus and dismissal. | If the browser intercepts the shortcut, retain the failure and test a pointer click separately. |
| [`F-030.query`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/?q={query}` | `OBSERVED_INTERACTION` | F001-REF-02 | Typing previously changed the URL and result summary. Retest rapid Chinese input, clearing, no matches and back navigation. | Reverse response timing for two synthetic queries to detect stale results. |
| [`F-030.filter`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/` | `LINK_OR_INDEX_ONLY` | F001-REF-02 + IDX-02 | Filters and load-more controls were seen. Change categories, load more and check mobile back navigation. | Check duplicates and access boundaries with a multipage synthetic index. |
| [`F-031.question`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/32) | Local synthetic question index | `NOT_TESTED` | — | Search by stem, year or formula text in question search. Check occurrence anchors and multiple sources. | Test text or specified normalization rules only. Verify mathematical equivalence separately. |

## Reading, display and printing

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-015.article`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/16) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 | Open a long article, follow a table-of-contents anchor and check scroll position and overlap after collapsing the sidebar. | Test three columns and a narrow drawer using long nested headings. |
| [`F-016.popover`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`, `/posts/` | `OBSERVED_INTERACTION` | F001-REF-05 + F001-CLOUD-04 | This pass opened settings by click; `Esc` hid the dialog and returned focus to its trigger. Keyboard opening and mutual exclusion remain untested. | Retest in an isolated browser to preserve user preferences. |
| [`F-016.theme`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`, `/posts/` | `OBSERVED_INTERACTION` | IDX-01 + F001-CLOUD-01–04 | This pass switched all four colors and inspected stable crops. Dark persisted across reload and navigation, then gray was restored. Cream uses the internal value `light`. Other per-color persistence checks remain pending. | Record missing states per color without substituting the system setting. |
| [`F-016.layout`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | IDX-01 | Test changes, reload and reset separately for width, layout, title area, table modes, fonts, size and paragraph spacing. | Capture each setting on one synthetic article. Leave unmeasured defaults unknown. |
| [`F-009.math`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/10) | `/posts/{article}/` | `NOT_TESTED` | — | Open mixed prose, formulas, matrices and nested answers. Expand answers and check clipping and expression fidelity. | Compare source LaTeX and MathML locally using synthetic formulas. |
| [`F-010.assets`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/11) | `/posts/{article}/` | `NOT_TESTED` | — | Follow images, attachments and internal links. Check load state, paths and rights. | When rights are missing, test only permitted source links and record gaps. |
| [`F-032.print`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/33) | `/posts/{article}/` | `NOT_TESTED` | — | Open print preview and check pagination, answer appendices, long tables and formulas per mode. Check `Ctrl+P` on ordinary pages. | Export only synthetic papers and exclude restricted content. |
| [`F-033.kit`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/34) | `/posts/{article}/` | `NOT_TESTED` | — | Expand nested components, zoom the mind map and check chart redraw, media and export. | Record unknown components individually and fall back to static descriptions. |

## Practice, mistakes and learning records

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-018.mode`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/19) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 + IDX-01 | Switch between expanded, collapsed, summary, hidden and practice modes. Check answer visibility, refresh and navigation. | Use a synthetic article with answers and check for leaks before practice submission. |
| [`F-019.lifecycle`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/20) | `/posts/{article}/` | `NOT_TESTED` | — | Start, cancel, submit twice and retry. Navigate 50 times and check listeners and records. | Replay each step with synthetic papers and isolated storage. |
| [`F-020.objective`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/21) | `/posts/{article}/` | `NOT_TESTED` | — | Submit single-choice, multiple-choice and true/false answers by pointer and keyboard. Check missing, extra, reordered and retried choices. | Compare against synthetic option sets. Leave unknown answers ungraded. |
| [`F-021.blank`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/22) | `/posts/{article}/` | `NOT_TESTED` | — | Fill text and formula blanks. Check empty answers, tolerance boundaries and original input display. | Route uncertain equivalence to manual review. |
| [`F-022.self`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/23) | `/posts/{article}/` | `NOT_TESTED` | — | Draft an explanation, proof or program, compare it with a solution and self-assess. Check skips and retries after refresh. | Store text drafts on synthetic items only. Never run user code. |
| [`F-023.progress`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/24) | `/posts/{article}/` | `NOT_TESTED` | — | Jump from the progress panel to unanswered, incorrect and pending occurrences. Reconcile totals and summaries. | Check denominators with repeated occurrences and subquestions. |
| [`F-026.empty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `OBSERVED_EMPTY_FIXTURE` | F001-REF-03 | An empty state and view controls were seen. Open mistakes in a fresh profile and check counts, prompts and actions. | Use a clean isolated profile and preserve existing history. |
| [`F-026.by-doc`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/docs` | `OBSERVED_INTERACTION_EMPTY_FIXTURE` | F001-REF-04 | The route and selection changed together with no data. Retest reload, back navigation and multi-document grouping. | If direct entry fails, switch from the overview and record both paths separately. |
| [`F-026.nonempty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `NOT_TESTED` | — | Answer incorrectly on a synthetic article, filter by subject, type and count, return to the source, mark mastered and restore. | If submission is unavailable, inspect the empty state and leave the nonempty flow untested. |
| [`F-027.retry`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/28) | `/mistakes/` | `NOT_TESTED` | — | Build a queue by mastery, exit and resume. Check that each retry adds an attempt and preserves history. | Cover boundaries with an empty queue and synthetic history. |
| [`F-028.notes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/29) | `/posts/{article}/` | `NOT_TESTED` | — | Edit notes, bookmarks and flags. Reload, view another occurrence, confirm deletion and inspect the public index. | Use disposable synthetic records only. |
| [`F-024.storage`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/25) | Isolated browser profile | `NOT_TESTED` | — | Restart after a synthetic attempt. Check upgrades, insufficient quota and unavailable storage. | Simulate failure in a separate browser profile without changing personal data. |
| [`F-025.transaction`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/26) | Synthetic paper in two tabs | `NOT_TESTED` | — | Double-submit, retry in two tabs and interrupt a transaction. Check atomic attempt and mistake updates. | Replay one attempt ID in an isolated database. |
| [`F-029.backup`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/30) | Two isolated profiles | `NOT_TESTED` | — | Export, restore into a fresh profile and import again. Check attempts, notes, mistakes and specialty progress. | Check rollback with damaged and incompatible backups without overwriting real records. |

## Specialty study and content interfaces

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-034.plan`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | Set a daily goal for a word list, study in segments and check progress and carryover the next day. | Advance a test clock over a synthetic list. The scheduling algorithm is unknown. |
| [`F-034.card`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | Check definitions, examples, ratings, undo, shortcuts, speech and restore separately. | Keep text available and record blocked playback when speech is unavailable. |
| [`F-035.select`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | Choose a paper, question and part. Check selection after switching and exiting full screen. | Check linked selection with synthetic nested items. Record unknown reset rules. |
| [`F-035.voice`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | Seek by sentence, pause, change speed, repeat and leave the page. Check resumption and audio cleanup. | Use authorized text and audio only. Check errors when permission is denied. |
| [`F-036.special`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/37) | Specialty page inventory | `NOT_TESTED` | — | Record each new specialty route, component, input and state transition. | Offer a permitted description or link and explicitly flag missing support. |
| [`F-037.export`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/38) | Local read-only interfaces | `NOT_TESTED` | — | Check scope, provenance and denial for Markdown, corpus manifests, RSS and read-only MCP separately. | Test denial with a synthetic manifest and exclude unauthorized text. |

## Engineering and acceptance dependencies

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-001.matrix`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/2) | Paired matrices | `NOT_TESTED` | — | Review evidence, status, test entry and gaps for each row. Check the language pair. | Keep acceptance pending if screenshots or assertions are missing. |
| [`F-002.source`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/3) | Pinned source tree | `NOT_TESTED` | — | Inventory a pinned revision and trace configuration, routes, lifecycle and build entry points. | Record unread scope and exclusions per file. |
| [`F-003.visual`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/4) | `/` | `NOT_TESTED` | — | Measure layout, typography, spacing and interaction states per device and theme. | Record blockers and gaps when inaccessible. |
| [`F-004.shell`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/5) | Local synthetic site | `NOT_TESTED` | — | Build a synthetic application and verify its identity and theme interface in a browser. | Record only static checks if dependencies are unavailable. |
| [`F-005.contract`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/6) | Manifest contract tests | `NOT_TESTED` | — | Check cross-repository versions, required fields, duplicate IDs and broken references. | Use agreed synthetic manifests and defer integration until the contract is settled. |
| [`F-006.import`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/7) | Isolated staging | `NOT_TESTED` | — | Test staging with corrupt hashes, invalid paths, unknown components and missing rights. | Isolate failed batches and check the previous version remains intact. |
| [`F-007.schema`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/8) | Document import fixtures | `NOT_TESTED` | — | Compare metadata, categories and versions before and after import. Verify invalid inputs are rejected. | Preserve and log unknown fields. |
| [`F-008.routes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/9) | Route build tests | `NOT_TESTED` | — | Build a route table and test Chinese paths, slashes, legacy aliases, collisions and anchors. | Block publication on collisions and list affected entries. |
| [`F-017.occurrence`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/18) | Synthetic cross-paper set | `NOT_TESTED` | — | Keep occurrences distinct across papers. Check source spans and revisions after migration. | Keep uncertain matches separate. |
| [`F-038.scope`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/39) | Demo and private test deployments | `NOT_TESTED` | — | Check page, index, asset and export permissions in synthetic demo and private test environments. | Withhold public distribution until permissions are verified. |
| [`F-039.rollback`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/40) | Versioned staging | `NOT_TESTED` | — | Switch from A to B and restore A. Check revoked resources and learning history. | Rehearse with synthetic history and exclude revoked content from restoration. |
| [`F-040.release`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/41) | Release candidate environment | `NOT_TESTED` | — | Check routes, accessibility, performance, permissions and all interactions with fixed data and environment. | Keep unmeasured metrics unknown and release blocked. |
| [`F-041.browser`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/42) | Synthetic site with Playwright | `NOT_TESTED` | — | Run passing and failing click, typing and refresh cases on a synthetic site. | Block on failure and retain screenshots and traces. |
| [`F-042.captures`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/43) | Private capture store | `NOT_TESTED` | — | Verify all three capture sets, metadata, hashes and rights. | Exercise the process on synthetic pages. Missing real captures still block acceptance. |
| [`F-043.diff`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/44) | Fixed page fixtures | `NOT_TESTED` | — | Introduce known layout and interaction defects and verify detection by visual reports and assertions. | When content differs, compare the shell and component geometry separately. |
| [`F-044.review`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/45) | Synthetic review records | `NOT_TESTED` | — | Remove screenshots, assertions, independent review or passing CI in turn. Verify rejection in each case. | Keep merges blocked on unresolved differences. |

## Evidence custody

This document cites only evidence IDs that do not include the reference origin. Historical `F001-REF` observations lack locked images; the four stable `F001-CLOUD` panel crops are now saved with hashes in private storage for independent inspection. Hashes do not constitute independent acceptance or replace local before/after captures. Absolute addresses, reference screenshots, and session evidence may be used only in lawful, access-restricted evidence channels; the public repository must not contain the reference origin, private question text, original images, or credentials. Public visual baselines must use synthetic data or authorized, properly redacted screenshots.

## Remaining gates

1. Complete actual interaction steps, expected states, permissions, times, and viewport records for every proposed reference feature.
2. Explicitly mark unconfirmed features as awaiting verification or proposed additions instead of inventing reference-side support.
3. For real frontend changes, retain reference, local before, and local after screenshots plus per-feature assertions. Retain any original evidence needing preservation in a controlled private evidence space.
4. Cover phone, tablet, and desktop; identify physical devices and simulated viewports separately. Do not mark untested cases as passed.
5. An independent agent must review the implementation and evidence before the corresponding issue can be merged and closed.

Before UI implementation, complete #42–#45. For each action record the relative route, time, browser, viewport, theme, steps, assertion, comparison, trace and hash in the authorized evidence store. Test widths of `1920`, `1440`, `1024`, `768`, `390` and `360` CSS pixels across the four color schemes. Resolve failures and retest before proceeding. Revert the documentation commit as one unit for rollback, then rerun `npm run check:docs`.

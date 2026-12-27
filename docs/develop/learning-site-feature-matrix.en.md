# F-001 feature baseline matrix (partial)

English | [中文](learning-site-feature-matrix.md)

Status: `REFERENCE_PARTIAL`. The matrix separates earlier desktop observations, public index entries and proposed tests. Project implementation, mobile behavior, before/after screenshot comparisons, and independent acceptance remain incomplete. This document is not sufficient to close the issue.

Repository baseline: `main@c344c50cd7b2c18b60886414b2be22f6b651b6b6`. Reference observations took place at approximately 00:10–00:13 on December 26, 2026 (UTC+8). The document viewport measured 1363 × 936 CSS px in the final browser observation. Earlier pages shared the same browser session but were not individually measured. Neither a physical mobile device nor a simulated mobile viewport was used.

## Status legend

- `OBSERVED_UI`: Visually observed an entry point or control only.
- `OBSERVED_INTERACTION`: Performed a reference interaction and observed the stated expected state; no learning records were submitted.
- `OBSERVED_DOM_NO_CAPTURE`: Actually exercised the interaction and read visible DOM state, but this pass lacks captures.
- `OBSERVED_PARTIAL`: Only some assertions completed, with explicit failures or unverified states remaining.
- `OBSERVED_EMPTY_FIXTURE`: Observed only the empty-data state.
- `OBSERVED_INTERACTION_EMPTY_FIXTURE`: Performed a read-only interaction but covered only the empty-data state.
- `LINK_OR_INDEX_ONLY`: Evidence is limited to a visible link or public web index; the corresponding function was not exercised.
- `NOT_TESTED`: No actual verification in this pass.
- The reference column describes reference behavior only. Engineering rows separately cite existing branch-test evidence. Scoped tests do not constitute complete implementation or overall acceptance; unmet dependencies remain open.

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

### Navigation, search and empty-mistakes follow-up

`F001-CLOUD-05` is the private operation receipt from December 26, 2026 at 11:24–11:30 (UTC+8), using an independent cloud browser at an actual 1363 × 936 CSS px viewport, DPR 1 and gray theme. Its 22 entries include capture failures, premature navigation samples and a locator correction; they are not 22 passed tests. The JSON SHA-256 is `8a234a29fc0e7ae08677ab53457b12c00ed057264b8d4906ef9f85550cee4cf5`, identifying the operation receipt rather than an image.

Both header-crop attempts returned `Page.captureScreenshot timed out`. No savable image bytes were produced, so this pass adds zero screenshots. The current cloud browser exposes no viewport-resize or device-emulation API; the required standard sizes were not measured. This tool limitation does not indicate that the reference page is inaccessible or waive screenshot, mobile, F-003 or F-042 acceptance.

| Scope | Actual observation | Still unverified |
| --- | --- | --- |
| Header and categories | Actual category, mistakes and search navigation; one category branch showed its heading and path navigation after the URL settled | Deeper levels, focus at every entry and distinct counts; premature failed navigation samples are retained |
| Footer and aggregate pages | Footer clicks reached tag and archive indexes; the tag snapshot contained 484 links, and archives included dated and undated groups | Tag detail, multi-tag filters, article entry, pagination and return; dynamic counts are not local fixed thresholds |
| Search | Exercised Chinese queries, no match, Clear, load more and category toggling; Clear restored input focus; 10→20 items retained initial order without duplicates | IME composition, actual reordered responses, phone behavior and history restore; an empty category result does not verify result membership |
| Search shortcut | Home-page `Ctrl+K` reached search | The later active element was still `BODY`; input focus was not established |
| Mistakes and backup controls | Empty mistakes, document view, empty collection, menu and data settings in the current profile were visible | No learning records, export, restore or cleanup; the immediate post-Escape menu sample remained visible. The settled retest appears below |

Failures and corrections are retained: the first category sample preceded the URL change, then a route wait preceded the assertion. One category locator failed because its accessible name lacked a space; no click occurred before correction. Menu hiding and shortcut focus remain open gaps; successful navigation cannot substitute for them. The pass ended on the home page in gray, without exporting article bodies, questions, learning records or backups.

#### Appearance and reader settings follow-up: `F001-CLOUD-06`

On 2026-12-26, an independent cloud browser opened the actual `/tags/2027考研/` tab at 1353 × 930 CSS px, initially in the gray theme. Exact steps: click the top-right “Appearance and reader settings (current theme: gray)” trigger; inspect the visible Background, Page layout, Top area, Table rendering, font, font size, paragraph spacing and default-answer controls; click “Green”; observe the page background turn pale green and the trigger label update to “current theme: green”; reload and observe the trigger still says green; reopen the panel and click “Restore defaults”; observe gray selected again and the trigger say gray. No other control was operated and no learning record was submitted or read.

Stable capture fingerprint: SHA-256 `02514b89af9477890e0b8a143583ba0867825d0e0079a558092f2efb7664f5d3` (PNG, 130631 bytes; settings panel and page appearance). The original remains in private evidence storage. This image records only this settings interaction; it is not a full-page visual baseline or a local implementation comparison. Other controls were not exercised.

#### Search and backup keyboard follow-up

Retest `F001-CLOUD-KBD-01` ran on December 26, 2026 at 11:43–11:45 (UTC+8) in an independent cloud browser with a 1363 × 936 CSS px viewport, DPR 1 and gray theme. After the category controls were ready, `Ctrl+K` on the home page opened `/search/`. The document was ready and the search input was present, with `BODY` as the active element. Pressing the shortcut again on the search page still left `BODY` active.

Opening the backup menu on `/mistakes/collections` made the export control visible with `aria-expanded=true`. After `Esc`, the wait for the export control to hide timed out. The trigger retained focus, and the export control stayed visible. Clicking the trigger again closed the menu and set `aria-expanded=false`. The capture call timed out, with zero images produced. The reading-settings keyboard check was interrupted before key dispatch. The retest observed interface state only. The private receipt SHA-256 is `b28f6ddc5679d66714818cf13944d6046a7b26eb4f677e869de618b8de7dd23c`.

### Single-tag navigation follow-up

The [historical operation receipt](https://github.com/JerryBlackoo/starlight-theme-folio/pull/46#issuecomment-8082276550) records one reference-side tag journey on December 26, 2026 at 10:17 (UTC+8). The run used Chrome and Playwright in an independent cloud environment at 1363 × 936 CSS px with the light theme. Counts describe that snapshot.

| Capture ID | Relative route | Assertion in the original receipt | Screenshot SHA-256 |
| --- | --- | --- | --- |
| `TAG-01` | `/tags/` | The index showed 484 tags and labeled the selected tag with 630 articles. | `fa3d8d97111698eb78b73a06dce7098c4cd998e13ef38c7535a8effb86b0c8ec` |
| `TAG-02` | `/tags/{tag}/` | After the destination heading appeared, its reported count and the number of distinct article links were both 630. | `26ebb5c9694c357b72d04b9e2c8d202a1f436e7ff983675b1d56000e2713bab3` |
| `TAG-03` | `/tags/{tag}/` | Reload preserved the heading, reported article count and distinct link count. | `67802fad18afd436321ec22962abe17b2e57ed1d39f9cba7d21f5eba79a6414b` |
| `TAG-04` | `/tags/` | Back returned to the index with the selected tag and its count visible. | `e721b1053da3dd7432e5c04082f05fc09da5ca1e7d0421df4439505ffde068de` |

The original operator viewed the four crops. The original images remain in private evidence storage. This update indexes the receipt and capture identifiers. Independent image review, standard viewports and Fork before/after comparison remain pending.

The integrated Fork fixture passed the single-tag flow in four Chromium profiles. Desktop used a 1440 × 900 viewport and phone emulation used 390 × 844, each with light and dark palettes. Each profile covered the index, detail, detail reload, opening a synthetic article, returning to detail, and returning to the index. The test checked the count, two distinct article links, retained palette and horizontal overflow. The hosted run verified the routes, palettes, pixel dimensions and hashes of 24 screenshots. Reference-side article opening, phone and dark observations, image comparison and independent review remain pending. [Hosted run](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52109874205) [Synthetic capture artifact](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52109874205/artifacts/17976328120)

## Home, navigation and search

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-011.home`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/12) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | Check the introduction, category cards and recent updates. Follow links and reconcile document, category and question counts against the dataset version. | Count questions and occurrences separately using a synthetic manifest with repeats. |
| [`F-012.header`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_INTERACTION` | F001-REF-01 + IDX-01 + F001-CLOUD-03 + F001-CLOUD-05 | The earlier Posts navigation preserved dark mode. The new pass clicked categories, mistakes and search and waited for `/categories/`, `/mistakes/` and `/search/`. New evidence contains DOM assertions only, without captures; per-entry focus remains untested. | If a link is hidden, record viewport and menu state and check its route separately. |
| [`F-012.footer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_DOM_NO_CAPTURE` | IDX-01 + F001-CLOUD-05 | Actual footer clicks reached `/tags/` and `/archives/`. History return, phone layout and action captures remain untested. | If layout changes, record the new position per device and retain the previous index observation. |
| [`F-012.drawer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `NOT_TESTED` | — | Open the mobile menu, navigate, reopen and close with `Esc` and check focus returns to the trigger. | Label emulated viewports and leave physical touch tests pending. |
| [`F-013.tree`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/14) | `/categories/` | `OBSERVED_DOM_NO_CAPTURE` | F001-REF-07 + IDX-02 + F001-CLOUD-05 | Entered `/categories/graduate-entrance/` from the index, then checked the heading and category-path navigation after the URL settled. The premature initial sample is retained; deeper levels, expansion and distinct counts remain untested. | Check omissions with nested, empty, cross-listed and uncategorized fixtures. |
| [`F-014.posts`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/posts/` | `OBSERVED_UI` | F001-REF-01 + IDX-02 + F001-CLOUD-03 | This pass entered Posts from the desktop header and observed the listing entry and sidebar. Pagination, reload, back navigation, ordering, duplicates and page size remain untested. | Use synthetic pages with ties and undated entries. |
| [`F-014.tags`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/tags/`, `/tags/{tag}/` | `OBSERVED_INTERACTION` | IDX-02 + F001-CLOUD-05 + TAG-01–04 | The light-mode desktop record covers the index, one tag detail, reload and Back. The detail count matched its distinct article links in that run. Reference-side multi-tag filters, phone and dark mode remain pending. | Wait for the destination heading before asserting. Retest overlap and empty results with synthetic data. |
| [`F-014.archives`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/archives/` | `OBSERVED_DOM_NO_CAPTURE` | F001-REF-06 + IDX-02 + F001-CLOUD-05 | Entered archives and observed groups for 2026, 2025, 2024, 2020 and undated entries. Article navigation, date filters and pagination remain untested. | Separate undated entries in synthetic archives and leave unknown rules open. |
| [`F-030.shortcut`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/` and `/search/` | `OBSERVED_PARTIAL` | IDX-01 + F001-CLOUD-05 + F001-CLOUD-KBD-01 | In the settled retest, the search input was present and focus stayed on `BODY` after the shortcut on both routes. Input focus, dismissal and mobile coverage remain pending. | If the browser intercepts the shortcut, retain the failure and test a pointer click separately. |
| [`F-030.query`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/?q={query}` | `OBSERVED_INTERACTION` | F001-REF-02 + F001-CLOUD-05 | Actually exercised a Chinese query, synthetic no-match query and Clear. Clear left an empty input, no query in the URL and focus on the search input. Consecutive replacement checks only the final state; IME composition, reordered responses and history return remain untested. | Reverse response timing for two synthetic queries to detect stale results. |
| [`F-030.filter`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/` | `OBSERVED_DOM_NO_CAPTURE` | F001-REF-02 + IDX-02 + F001-CLOUD-05 | Load more increased actual result items from 10 to 20 with unique links and preserved initial order. A category toggle produced selected and empty states, then was restored. Empty results do not prove category membership; phone and return behavior remain untested. | Check duplicates and access boundaries with a multipage synthetic index. |
| [`F-031.question`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/32) | Local synthetic question index | `NOT_TESTED` | — | Search by stem, year or formula text in question search. Check occurrence anchors and multiple sources. | Test text or specified normalization rules only. Verify mathematical equivalence separately. |

## Reading, display and printing

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-015.article`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/16) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 | Open a long article, follow a table-of-contents anchor and check scroll position and overlap after collapsing the sidebar. | Test three columns and a narrow drawer using long nested headings. |
| [`F-016.popover`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`, `/posts/` | `OBSERVED_INTERACTION` | F001-REF-05 + F001-CLOUD-04 | This pass opened settings by click; `Esc` hid the dialog and returned focus to its trigger. Keyboard opening and mutual exclusion remain untested. | Retest in an isolated browser to preserve user preferences. |
| [`F-016.theme`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`, `/posts/` | `OBSERVED_INTERACTION` | IDX-01 + F001-CLOUD-01–04 | This pass switched all four colors and inspected stable crops. Dark persisted across reload and navigation, then gray was restored. Cream uses the internal value `light`. Other per-color persistence checks remain pending. | Record missing states per color without substituting the system setting. |
| [`F-016.layout`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/posts/{article}/` | `OBSERVED_UI` | IDX-01 + F001-CLOUD-06 | The panel was opened and its layout, top-area, table, font, size, spacing and default-answer controls were observed; only green selection, reload persistence and restore-defaults were tested. Other setting changes, reloads and resets remain untested. | Capture each setting on one synthetic article. Leave unmeasured defaults unknown. |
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
| [`F-026.empty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `OBSERVED_EMPTY_FIXTURE` | F001-REF-03 + F001-CLOUD-05 | The current cloud browser profile actually showed zero mistakes and an empty state. A new tab is not fresh storage; existing data was not cleared and the nonempty flow was not verified. | Use a clean isolated profile and preserve existing history. |
| [`F-026.by-doc`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/docs` | `OBSERVED_INTERACTION_EMPTY_FIXTURE` | F001-REF-04 + F001-CLOUD-05 | Actually switched to `/mistakes/docs` and collections, checking routes, selection and empty states. Reload, history return and multi-document grouping remain untested. | If direct entry fails, switch from the overview and record both paths separately. |
| [`F-026.nonempty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `NOT_TESTED` | — | Answer incorrectly on a synthetic article, filter by subject, type and count, return to the source, mark mastered and restore. | If submission is unavailable, inspect the empty state and leave the nonempty flow untested. |
| [`F-027.retry`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/28) | `/mistakes/` | `NOT_TESTED` | — | Build a queue by mastery, exit and resume. Check that each retry adds an attempt and preserves history. | Cover boundaries with an empty queue and synthetic history. |
| [`F-028.notes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/29) | `/posts/{article}/` | `NOT_TESTED` | — | Edit notes, bookmarks and flags. Reload, view another occurrence, confirm deletion and inspect the public index. | Use disposable synthetic records only. |
| [`F-024.storage`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/25) | Isolated browser profile | `NOT_TESTED` | — | Restart after a synthetic attempt. Check upgrades, insufficient quota and unavailable storage. | Simulate failure in a separate browser profile without changing personal data. |
| [`F-025.transaction`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/26) | Synthetic paper in two tabs | `NOT_TESTED` | — | Double-submit, retry in two tabs and interrupt a transaction. Check atomic attempt and mistake updates. | Replay one attempt ID in an isolated database. |
| [`F-029.backup`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/30) | Two isolated profiles | `OBSERVED_DOM_NO_CAPTURE` | F001-CLOUD-05 + F001-CLOUD-KBD-01 | Earlier observations covered export, restore and cleanup controls. The settled `Esc` check timed out while the menu stayed open. Clicking the trigger closed it. File actions, safety checks and visual evidence remain pending. | Check rollback with damaged and incompatible backups without overwriting real records. |

### First-use vocabulary plan

`F001-CLOUD-07` ran on December 26, 2026 at 12:55–12:58 (UTC+8) in an independent cloud browser at `/posts/graduate-entrance/english/2027-words/`, using the gray theme, a 1363 × 936 CSS px viewport and DPR 1. The dialog offered four wordbooks and four target presets. The initial selections were the English I crash-review book and the 7-day target, with fields showing 60 minutes and 7 days. Clicking the English II crash-review book and the 14-day target updated the selected states and both values to 40 minutes and 14 days. The initial selections were then restored. The plan stayed in preview and was never submitted.

Two 1353 × 929 captures were inspected and retained privately. The comparison confirmed that the wordbook highlight, target highlight and both fields followed the selections. The initial capture has SHA-256 `2b9f387ddef8f03380c5780c099fde450593176326cfab55780f12f13a82dfd0`. The changed-selection capture has SHA-256 `fb9713758e4b8f9ea72f2cec0f27795692874028917709f04c6d7a816e0a9de8`. Keyboard, narrow viewport, dark theme, post-start state, day rollover and restoration remain unverified.

## Specialty study and content interfaces

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-034.plan`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `OBSERVED_PARTIAL` | IDX-03 + F001-CLOUD-07 | Changing the wordbook and duration preset updated the visible selection. The plan was never started. Saving, segmented progress, carryover and scheduling remain unverified. | Test preset wiring with a synthetic list, then advance a test clock to check persistence and day rollover while preserving existing records. |
| [`F-034.card`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | Check definitions, examples, ratings, undo, shortcuts, speech and restore separately. | Keep text available and record blocked playback when speech is unavailable. |
| [`F-035.select`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | Choose a paper, question and part. Check selection after switching and exiting full screen. | Check linked selection with synthetic nested items. Record unknown reset rules. |
| [`F-035.voice`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | Seek by sentence, pause, change speed, repeat and leave the page. Check resumption and audio cleanup. | Use authorized text and audio only. Check errors when permission is denied. |
| [`F-036.special`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/37) | Specialty page inventory | `NOT_TESTED` | — | Record each new specialty route, component, input and state transition. | Offer a permitted description or link and explicitly flag missing support. |
| [`F-037.export`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/38) | Local read-only interfaces | `NOT_TESTED` | — | Check scope, provenance and denial for Markdown, corpus manifests, RSS and read-only MCP separately. | Test denial with a synthetic manifest and exclude unauthorized text. |

## Engineering and acceptance dependencies

| Feature and issue | Route or proposed test setup | Reference status | Evidence | Observation or test to run | Fallback |
| --- | --- | --- | --- | --- | --- |
| [`F-001.matrix`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/2) | Paired matrices | `NOT_TESTED` | — | Review evidence, status, test entry and gaps for each row. Check the language pair. | Keep acceptance pending if screenshots or assertions are missing. |
| [`F-002.source`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/3) | Pinned source tree | `NOT_TESTED` | [PR #49](https://github.com/JerryBlackoo/starlight-theme-folio/pull/49) | Engineering evidence accounts for 468 pinned baseline files, 345 complete readings and individual exclusions; bilingual mapping and documentation corrections passed scoped checks. This reference column does not describe source-work status. F-001 dependency and overall F-002 acceptance remain incomplete. | Record unread scope and exclusions per file. |
| [`F-003.visual`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/4) | `/` | `NOT_TESTED` | F001-CLOUD-01–05 | Only the four earlier settings-panel crops at a 1363 × 936 viewport are available. Two screenshot API timeouts produced no new images. Standard viewports, full-page presentation and the complete visual baseline remain missing. | Record blockers and gaps when inaccessible. |
| [`F-004.shell`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/5) | Local synthetic site | `NOT_TESTED` | [PR #47](https://github.com/JerryBlackoo/starlight-theme-folio/pull/47) + [PR #48](https://github.com/JerryBlackoo/starlight-theme-folio/pull/48) | The minimal synthetic application was built; its four application inputs retained their bytes and were exercised by the browser-gate branch. Evidence is scoped to those PR revisions. F-004 dependencies, the complete shell and overall acceptance remain pending. | Record only static checks if dependencies are unavailable. |
| [`F-005.contract`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/6) | Manifest contract tests | `NOT_TESTED` | — | Check cross-repository versions, required fields, duplicate IDs and broken references. | Use agreed synthetic manifests and defer integration until the contract is settled. |
| [`F-006.import`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/7) | Isolated staging | `NOT_TESTED` | — | Test staging with corrupt hashes, invalid paths, unknown components and missing rights. | Isolate failed batches and check the previous version remains intact. |
| [`F-007.schema`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/8) | Document import fixtures | `NOT_TESTED` | — | Compare metadata, categories and versions before and after import. Verify invalid inputs are rejected. | Preserve and log unknown fields. |
| [`F-008.routes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/9) | Route build tests | `NOT_TESTED` | — | Build a route table and test Chinese paths, slashes, legacy aliases, collisions and anchors. | Block publication on collisions and list affected entries. |
| [`F-017.occurrence`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/18) | Synthetic cross-paper set | `NOT_TESTED` | — | Keep occurrences distinct across papers. Check source spans and revisions after migration. | Keep uncertain matches separate. |
| [`F-038.scope`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/39) | Demo and private test deployments | `NOT_TESTED` | — | Check page, index, asset and export permissions in synthetic demo and private test environments. | Withhold public distribution until permissions are verified. |
| [`F-039.rollback`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/40) | Versioned staging | `NOT_TESTED` | — | Switch from A to B and restore A. Check revoked resources and learning history. | Rehearse with synthetic history and exclude revoked content from restoration. |
| [`F-040.release`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/41) | Release candidate environment | `NOT_TESTED` | — | Check routes, accessibility, performance, permissions and all interactions with fixed data and environment. | Keep unmeasured metrics unknown and release blocked. |
| [`F-041.browser`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/42) | Synthetic site with Playwright | `NOT_TESTED` | [PR #48](https://github.com/JerryBlackoo/starlight-theme-folio/pull/48) | A fixed revision completed eight real browser tests and four verifier regressions in independent CI, retaining 28 original canonical captures and nine traces. Code and artifacts received scoped independent review. Reference behavior and prerequisites remain unaccepted; the issue stays open. | Block on failure and retain screenshots and traces. |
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

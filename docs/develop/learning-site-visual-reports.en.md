# Learning-site per-feature visual difference reports

English | [中文](learning-site-visual-reports.md)

## Scope and dependencies

This facility implements the F-043 T-043 demonstration, depending on [F-041 browser infrastructure](learning-site-browser-tests.en.md) and [F-042 three-stage evidence](learning-site-visual-evidence.en.md). It introduces actual layout and answer-interaction faults on the original synthetic reading page, requires the comparator and browser assertions to detect them, removes the injection, repeats the complete operations, and retains reference, before, faulty, and repaired originals.

This work package changes neither the theme nor content and adds no dependencies. The already pinned Playwright / Chromium performs capture and PNG decoding. F-001 real reference investigation, F-003 complete visual and interaction baselines and permissions, and F-044 independent merge gates remain prerequisites. This does not establish real reference equivalence, completion of all features, or merge permission. Parent PRs and incomplete issues remain open.

## Stages and real faults

| Stage | Application source | Actual behavior |
| --- | --- | --- |
| `reference` | Fixed baseline SHA | First real interaction and full-page capture |
| `before` | Same baseline SHA | Repeat operations in new contexts; never copy the reference image |
| `layout-defect` | Fixed candidate SHA | Add `36px` of prose top padding within the browser test context |
| `interaction-defect` | Same candidate SHA | Prevent the first answer-summary click from expanding it; the original visibility assertion really fails |
| `after` | Same candidate SHA | New contexts without injection repeat operations and capture |

`tests/visual/report.spec.ts` imports the unchanged F-042 operation test and adds evidence hooks and explicit synthetic faults. No application file is modified. Repair means removing the injection and starting a fresh browser context, recorded as `repairRound: 1`. This demonstrates detection and recovery, without presenting it as a theme bug-fix commit.

The layout scenario retains the original prose, math, table, theme, focus, answer, and footer assertions; pixel comparison must detect the displacement. The interaction scenario does not use `test.fail`; the original assertion, JSON outcome, and trace remain failed. Detection accepts that negative fixture only when all four projects fail at the specified answer visibility assertion, with no global errors, unrelated failures, skips, or retries. Server errors, font mismatches, and other failures cannot stand in for successful detection.

Each fault first executes a comparison command that really exits nonzero, after which `detect` checks the failure kind and all four projects. Negative reports remain `FAIL`, and their detection receipts explicitly set `acceptance: false`. The next scenario cannot start until the previous fault is correctly detected; clean repaired images and assertions must all pass.

## Comparability and thresholds

Desktop `1440 × 900` and mobile `390 × 844` cover light `gray` and `dark`, with DPR `1`, locale `en-US`, timezone `UTC`, and reduced motion. Every capture retains the original F-041 requirement for two consecutive identical samples and complete original images.

Pixel comparison requires identical four content/configuration fixture hashes, viewport, theme, browser / Playwright / Node versions, operating-system identity, committed WOFF2 font bytes, loaded font information, and actual font response bytes. Fonts are measured from the real commits and build artifacts, rather than assumed equal by name.

The fixed policy is `channelTolerance: 0` and `allowedChangedPixels: 0`, without masks, crops, resizing, or ignored antialiasing edges. It compares complete RGBA pixels and reports changed pixel count, ratio, and enclosing region. Different full-page dimensions also count as differences. The diagnostic canvas only adds transparent space outside the smaller image; it never scales or discards original pixels. Red marks changed pixels in a derived difference image; gray is only the diagnostic backdrop. Original PNG files stay unchanged.

When inputs differ, the tool does not calculate a pixel verdict. It reports horizontal shell geometry and token differences and requires independent structural review. Content-dependent heights and footer vertical positions do not establish shell equivalence across prose. This route cannot automatically pass the pixel gate or disguise a defect as incomparability.

## Evidence and per-feature reports

`F043.layout` and `F043.interaction` separately record their fault, repair round, and three-stage evidence. Both demonstrations share the same synthetic reading page and F-042 real-operation chain. They retain the original `F042.capture` identifier and never present one image as a separate capture.

The exclusive root contains the top-level `plan.json`, original F-042 stages and ledger under `clean/`, two faults under `probes/`, per-project differences and reports under `reports/`, and the final `report.json`. Every stage also records actual process exit status, execution order, and completion time. Actual UTC timestamps in `beforeEach` and `afterEach` bound each capture, within the phase start and subprocess completion. The sum of Playwright timeout slots in `duration` is not used as a wall-clock endpoint, and no timing tolerance is added.

Each comparison retains both originals, metadata, fonts/environment, component geometry, color/typography tokens, actual assertion outcomes and errors, screenshot hashes, consecutive-sample proof, and trace. SHA-256 records bind actual bytes of originals, attachments, samples, reports, and differences. Escaping paths, symlinks, empty files, old directories, and report overwrite are rejected. These hashes establish integrity, not signatures or reviewer approval.

The final report writes `SYNTHETIC_DETECTION_AND_REPAIR_PASS_REVIEW_PENDING` only when reference-to-before, reference-to-repaired, and before-to-repaired comparisons all pass. Independent original-image and assertion review remains required. Equal empty images cannot establish complete content; stable sampling and compilation do not replace viewing images.

## Independent cloud execution

`.github/workflows/visual-reports.yml` checks out exact baseline and candidate sources on an independent GitHub Actions runner, installs locked dependencies, builds both sites, and starts its own preview server. It does not connect to a user device or user-local service. The commands below likewise apply only to independent cloud checkouts.

```bash
node scripts/visual-report.mjs init "$ROOT" "$RUN_ID" "$BASE_SHA" "$HEAD_SHA" "$BASE_DIR" "$HEAD_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" reference "$BASE_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" before "$BASE_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" layout-defect "$HEAD_DIR"
node scripts/visual-report.mjs detect "$ROOT" layout-defect
node scripts/visual-report.mjs run-phase "$ROOT" interaction-defect "$HEAD_DIR"
node scripts/visual-report.mjs detect "$ROOT" interaction-defect
node scripts/visual-report.mjs run-phase "$ROOT" after "$HEAD_DIR"
node scripts/visual-report.mjs compile "$ROOT"
bun run test:visual:unit
bun run test:visual:report:unit
```

Browser Canvas decodes PNG files. Node unit tests invoke the same pure pixel algorithm. Arrays and report samples used in unit tests validate algorithms and rejection contracts only, not actual browser evidence. CI attempts to upload available originals, failed traces, and diagnostics on success or failure with 30-day retention. Save long-term review material to an authorized library before expiration.

## Independent acceptance and rollback

An independent reviewer must view the four projects' clean three-stage images, layout-fault and interaction-fault originals, and difference images; check actual clicks, failed assertions, two nonzero comparison exits, complete repaired reruns, all sources and hashes; and explicitly record unresolved differences. Successful negative-fixture detection must not relabel the broken feature itself as passed.

The PR must identify the exact candidate SHA, parent PR, actual CI, artifact ID/overall hash, image and report index, independent conclusion, and unmet dependencies. Changed capture or comparison rules require a fresh run directory while retaining old failures. Reverting this work package removes the F-043 workflow, configuration, scripts, tests, and docs; original F-041 / F-042 capture implementations and application sources remain intact. Published evidence and reviews stay preserved.

# Learning-site three-stage capture evidence

English | [中文](learning-site-visual-evidence.md)

## Scope and prerequisites

This facility implements the synthetic-page demonstration in F-042 T-042. It reuses the [F-041 browser facility](learning-site-browser-tests.en.md) and runs the same collector against actual baseline and candidate checkouts to produce reference, before and after captures. The reference is explicitly `synthetic-baseline`, using original synthetic prose and theme assets covered by the repository license register.

This infrastructure does not change the theme or synthetic pages. The real reference investigation in F-001 and the complete visual/interaction baseline and rights boundary in F-003 remain outstanding. Unavailable access, missing images and failed actions must remain explicit; this workflow accepts no external reference URL and offers no access or rights bypass. Existing real-reference observations, private captures and learning records must remain outside this artifact.

The current matrix contains four desktop/mobile and light/dark projects. Green, cream, other browsers and the full feature matrix remain future scope. F-043 visual differences and failure injection, and F-044 independent merge gates, remain separate. The Issue stays open until independent acceptance and prerequisite completion are recorded.

## Stages and naming

| Stage       | Actual application source                                                 | Purpose                                                                                             |
| ----------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `reference` | Full PR baseline commit SHA                                               | Original synthetic reference, with no real-reference equivalence claim                              |
| `before`    | The same baseline SHA, with a restarted server and fresh browser contexts | Independently execute the pre-change actions; copied reference images cannot represent new captures |
| `after`     | Full PR candidate commit SHA                                              | Repeat the same steps on candidate source                                                           |

The collector comes from the candidate commit; the page server works in the phase's source checkout. Tests read the actual `git rev-parse HEAD`, require clean tracked files, and separately record the harness SHA. Four synthetic input hashes in the plan come from committed objects read with `git show SHA:path`; capture-time file hashes must match each input.

Every run exclusively creates `folio-visual-run-attempt`. Existing roots, phase directories and ledgers are rejected, preserving failed evidence. The bundle contains `plan.json`, each phase's `phase.json`, `results.json`, `tests/project/`, and the final `ledger.json`. The canonical image in each project is `F042.capture-phase.png`, accompanied by metadata, actions and rights, all original stability samples, and a Playwright trace.

## Metadata and real actions

The projects are `desktop-light`, `desktop-dark`, `mobile-light` and `mobile-dark`. Desktop uses 1440 × 900; mobile uses 390 × 844. All use DPR 1, `en-US`, `UTC` and reduced motion. Mobile projects enable mobile layout and touch support. Light mode actually selects `gray`; dark mode selects `dark`.

Every real run checks source identity, opens `/fixtures/reading/`, asserts prose, formula and table content, clicks the theme menu and confirms focus, opens and closes the answer, scrolls the footer into the viewport, and returns to the declared `(0, 0)` capture origin. Records include UTC completion times for passed steps, URL, viewport, theme, scroll position, browser / Playwright / Node versions, four input hashes, and actual application and harness SHAs.

Full-page capture reuses F-041: loaded fonts, completed theme transition, two animation frames before every sample, up to six retained originals, and two final byte-identical samples before a canonical image is written. Original PNGs and failed traces are retained, without cropping away problems, masking or increased pixel tolerance. The F-041 automatic fixture rejects page errors and external requests. Identical images can both be blank; content assertions and stable sampling do not replace independent inspection of the originals.

Rights fields are fixed to original synthetic prose, repository-licensed assets, the `THIRD-PARTY-LICENSES.md` register and `public-synthetic-only`. Redaction explicitly records no transformation because this sample contains no private records or external reference capture. These fields declare this capture scope; they do not automatically determine rights for other material.

## Execution and evidence validation

`.github/workflows/visual-captures.yml` installs locked dependencies and Chromium in an independent GitHub Actions runner, builds baseline and candidate separately, starts its own preview servers, and performs the three stages sequentially. PR runs use actual base and head SHAs; manual runs require a full baseline SHA. The following commands likewise target independent cloud checkouts. `BASE_DIR` and `HEAD_DIR` must be two already-built, actual checkouts.

```bash
node scripts/visual-capture-bundle.mjs init "$EVIDENCE_ROOT" "$RUN_ID" \
  "$BASE_SHA" "$HEAD_SHA" "$BASE_DIR" "$HEAD_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" reference "$BASE_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" before "$BASE_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" after "$HEAD_DIR"
node scripts/visual-capture-bundle.mjs compile "$EVIDENCE_ROOT"
bun run test:visual:unit
```

The compiler requires exactly four projects per stage, all passing on the first attempt, with no skips, retries, unexpected results or global errors. It checks stage order and run times, source SHAs, committed input hashes, actual image and raw-sample hashes, attachment/original identity, stability proofs, steps, rights and redaction fields. Missing or empty files, escaping paths and symlinks fail. PNG signatures/dimensions and ZIP signatures are preliminary format checks, with no claim to fully decode images or validate every trace event.

Success writes only `EVIDENCE_COMPLETE_REVIEW_PENDING`. The ledger inventories relative paths, sizes and SHA-256 hashes for images, metadata, traces, raw samples and reports, chaining the plan and three stage events. This chain detects changed record content; it is not a signature, reviewer approval or independent source of authenticity. Programmatically generated images and format stand-ins in unit tests exercise rejection logic only. Real browser evidence must come from an actual CI run.

After extraction, check the ZIP digest against the GitHub artifact receipt. Pass the original runner evidence root shown in the report when replaying absolute attachment paths in a separate workspace.

```bash
node scripts/visual-capture-bundle.mjs verify "$EXTRACTED_BUNDLE" "$RUNNER_EVIDENCE_ROOT"
```

The verifier uses the recorded compilation time and compares the rebuilt ledger byte for byte. Original files stay intact. Paths outside the bundle, symlinks and remapped attachments from another capture phase fail verification. Review the original images as described below.

## Independent review and change ledger

Reviewers must verify actual CI checkout SHAs against the plan, inspect the twelve canonical originals and relevant raw samples, check prose, table, footer, theme and action assertions, examine traces, reports and hashes, and record specific differences and dispositions. When baseline and candidate pages are unchanged, matching images are expected; they do not establish real-reference equivalence or completion of other features.

Each new baseline or fix uses a new commit and run directory, retaining previous artifact identity and a change explanation instead of replacing images or rewriting historical ledgers. The workflow attempts to upload available diagnostics on success or failure, with 30-day artifact retention. Originals needed for longer review should be saved to an authorized Library before expiry, with artifact ID and whole-artifact hash recorded. Partial failed artifacts must not be labeled complete three-stage evidence.

The PR should record its prerequisite baseline PR, exact candidate SHA, run link, artifact ID, ledger hash, twelve-image index, independent review and outstanding prerequisites. The implementer must not self-close the Issue. F-043 difference policy, F-044 review and actual merge remain separate steps.

## Rollback

Reverting this work package removes its independent workflow, capture configuration, ledger script, tests and command entry points while retaining F-041 capture behavior and theme source. Preserve earlier artifacts and published reviews, and record the rollback commit and reason. A failure fix starts a new evidence root; deleting an old trace and relabeling the same directory as passing is forbidden.

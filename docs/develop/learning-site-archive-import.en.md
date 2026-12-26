# Controlled archive import for the learning site

[简体中文](learning-site-archive-import.md)

## Scope and dependencies

`F-006` adds Linux filesystem staging and activation to the existing `F-005` public exchange contract. The entry point is `scripts/import-archive.mjs`, reusing the original-byte, rights, reference, field and span checks in `src/lib/archive-adapter.ts`. The caller must supply an independently trusted manifest SHA-256, dataset version and explicit `public` audience. Package declarations cannot replace that pin.

The implementation accepts an already downloaded directory. It neither accesses source URLs nor infers future network permission from recorded grants. Public tests contain only original synthetic material. Staged data is not written into Astro content collections, public site directories or Pagefind. `F-007` metadata mapping, `F-009` safe display, subsequent full-text indexing and `F-039` reviewed rollback policy continue to govern later consumption.

The parent includes PR #62's fixed Unicode 15.0 classification correction; its independent review and cross-runtime acceptance remain separate. Success here does not establish acceptance of the parent contract, reference-site evidence or the whole Issue.

## Invocation and storage

Use Node 24, the repository's fixed dependencies and an independent cloud Linux filesystem. Input and store roots must be absolute paths, without symlinks or overlapping directories. The store root must already exist, belong to the current user and have no group or other permission bits. The importer also refuses stores inside the application checkout. Operators must keep it outside any other server's published directories as well.

```sh
mkdir -m 700 /srv/folio-private-store
node scripts/import-archive.mjs \
  --input /srv/downloaded-public-exchange \
  --store /srv/folio-private-store \
  --manifest-sha256 TRUSTED_MANIFEST_SHA256 \
  --dataset-version TRUSTED_DATASET_VERSION \
  --audience public
```

The programmatic interface is shown below. `readCurrentArchive` revalidates the current version and returns its pin and frozen catalog metadata, never the body. A new empty store returns `null`. Returned metadata is not permission evidence for a different input package.

```js
import { activateArchive, readCurrentArchive } from "../../scripts/import-archive.mjs";

await activateArchive({
  inputDirectory: "/srv/downloaded-public-exchange",
  storeDirectory: "/srv/folio-private-store",
  pin: {
    manifestSha256: "independently-verified-64-lowercase-hex-characters",
    datasetVersion: "original-v1",
    audience: "public",
  },
});
const current = await readCurrentArchive({ storeDirectory: "/srv/folio-private-store" });
```

Original package bytes live under `versions/<manifestSha256>/package/`, with a sibling `catalog.json`. The atomically replaced `current.json` pointer binds the manifest, dataset, catalog hash and content profile. `staging/` holds only random attempt directories and pending pointers. `rejections/` contains error-code reports without bodies, source URLs or submitted paths. Before another activation, `history/` records the observed current pointer so previously superseded versions can be distinguished from complete versions that were never activated.

Files are created as `0600` and managed directories as `0700`. The importer never automatically deletes saved versions or removes an existing lock. The store owner and writers following the same locking protocol form the trust boundary. This mechanism does not attempt to defend against another program with the same system identity and the ability to rewrite the entire store.

## Validation and content boundaries

Root components are opened individually with symlinks refused. Linux file-descriptor paths anchor opened directories without resolving mutable parents again. Input names are restricted to the manifest, seven fixed JSONL tables and `blobs/<64 lowercase hex characters>`. Only regular single-link files are read. Size, modification and status checks before and after reading detect unstable inputs; file counts, total bytes, per-file size and manifest size are bounded.

A controlled snapshot is written into private staging, read back from actual staged files and passed to the complete `F-005` validator. Default limits are 100,000 files, 128 MiB total, 16 MiB per file and a 64 KiB manifest. Bodies are additionally limited to 4 MiB and 250,000 parsed nodes. Callers may tighten `maxFiles`, `maxTotalBytes`, `maxFileBytes` and `maxBodyBytes` through `limits`, but cannot raise their ceilings. Original bytes are neither newline-normalized nor re-encoded.

The initial `inert-text-v1` profile admits only UTF-8 `text/plain` and `text/markdown`. It reuses the existing Markdown dependency's parser; incoming content reaches only `parse()`. The string rendered to initialize the parser context is empty. Incoming bodies never reach MDX, Kit components, the export degrader or template evaluation.

Raw HTML, complete or incomplete JSX tags, module imports/exports, front matter, control characters, embedded images and links other than HTTPS or fragment anchors are refused by default. Fenced and inline code remain inert examples; ordinary math inequalities and original CRLF bytes are retained. This is a conservative admission profile, not a general HTML sanitizer. HTML, MDX, SVG, scripts and binary images are currently unsupported and are not silently stripped or transformed. Safe media and complex component support require an explicit later extension and independent review.

Catalog status is independent of body inclusion. Lawful metadata-only, unresolved and blocked entries retain their permitted metadata. Zero-question documents, unclassified documents and independent assets are not filtered by question counts. A final version can contain only bodies the original contract allows to be delivered.

## Atomic commit, failures and recovery

An activation holds `.activation.lock`, created exclusively. Any current version is fully revalidated first. After staging checks and catalog projection, files and directories are synced, and the complete version directory is moved into `versions/`. A final same-filesystem `rename` replaces `current.json`; readers observe a complete old or complete new pointer.

Rejections before the pointer switch leave that pointer unchanged and preserve original bytes of older versions. Normal cleanup removes this attempt's staging and releases only its own lock. A pre-commit I/O fault can leave a complete, never-activated version; retrying the same independent pin first revalidates that version in full. Reimporting the current version returns `UNCHANGED`. Direct reactivation of a previously superseded version is refused, preventing failure recovery from becoming an unreviewed historical rollback.

The pointer rename is the commit point. A subsequent directory-sync failure returns `ACTIVATED` with `durability: UNKNOWN_AFTER_COMMIT`, never a false claim that the old pointer remains. Cleanup failure produces `cleanupStatus: INCOMPLETE` and may leave private staged content or a lock for inspected manual recovery. A process crash can likewise leave a lock or staging. Do not automatically remove locks, publish staging or force a rollback without validating actual state.

An error from the final pointer `rename` itself is not sufficient evidence that no switch occurred. The importer keeps its lock and fully revalidates actual current state. A verified candidate pointer yields `ACTIVATED` with uncertain durability. An observed old value, absent current value or unreadable state instead yields explicit `COMMIT_OUTCOME_UNKNOWN` and `UNKNOWN_COMMIT_RESULT`. Reports retain the observation without inventing `REJECTED` or an unchanged-old-version claim. Cleanup ownership begins as soon as exclusive creation of the temporary pointer succeeds, including when writing or syncing then fails. If an uncertain rename already moved that file, absence of its old temporary path is not misreported as failed cleanup.

`COMMIT_OUTCOME_UNKNOWN` also retains this attempt's `.activation.lock` and returns `writeBarrier: RETAINED_FOR_RECOVERY`. Later writers remain blocked until an operator stops relevant writes, checks actual state and explicitly handles the lock. Merely observing an old value does not automatically remove this barrier. An `ACTIVATED` result with a fully revalidated candidate pointer follows the existing lock-cleanup rules.

The CLI returns `0` for normal activation or an idempotent result, `1` with sanitized JSON for definite pre-commit rejection, and `2` for incomplete durability/cleanup or an unknown commit result. For recovery, first stop other writers, preserve error reports and old versions, verify the actual active pin through `readCurrentArchive`, then handle temporary state proven to be abandoned. Historical rollback, withdrawal and deletion need the later dedicated rights review process.

## Verification and browser evidence

Focused tests create real directories, files, symlinks and concurrent writers. They cover original-byte persistence, complete reads, rights refusal, bad hashes, unknown components, bounds, lock preservation, invalid pointers, read-time mutation, pre-commit retries, pending-pointer write/sync failures, lost rename responses and failed readback, post-commit uncertainty and cleanup failures. Injection is a reliability simulation over actual temporary files, not a claim to have observed a physical storage fault. All inputs are original `example.invalid` data. Original `F-005` regressions remain included; successful compilation or assertions cannot establish reference-site equivalence.

`.github/workflows/archive-import.yml` checks out the actual PR head in independent GitHub Actions Linux runners. It executes original contract and new tests, formatting, lint, types, bilingual documentation, the npm package manifest and the real application build. The test pipeline explicitly uses Bash with `pipefail`, with an expected-failure control proving that `tee` cannot mask Node's nonzero exit. Raw TAP and commit/tree/runtime receipts are preserved separately.

This filesystem import feature does not change the UI, but applicable-page evidence is still refreshed. A second job reuses the existing `F-041` Playwright tests and stable-capture logic at fixed commit `5ddcf75ae142aec851d478121a8789b47d8fe6da`, binding only the application working directory and output paths to this PR. Four desktop/mobile and light/dark combinations exercise home, reading, answer disclosure, search, scroll and refresh, retaining original images, consecutive samples, assertions and traces. Receipts distinguish application and harness commits. Synthetic pages are not external references and are not evidence that imported bodies have been rendered.

The existing `F-044` acceptance mechanism and real independent Agent review remain in use; no second approval decision engine is added. Parent PRs, reference coverage, permissions and actual required-review rules remain separate gates. This workflow has no merge or issue-closing authority and does not close `F-006` automatically.

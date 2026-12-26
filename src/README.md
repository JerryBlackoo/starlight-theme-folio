# Learning-site fixture

This is the minimal synthetic application for F-004 (Issue #5). It follows the upstream `demo` branch's root application layout, using the existing local workspace theme package. The application's target branch is `learning-site`; the publishable package on `main` keeps its existing defaults. The proposed `apps/learning-site` directory is not needed for an already separate application branch.

## Run

Use the repository's Node requirement and Bun 1.4.4:

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun run preview --host 127.0.0.1
```

The output contains only the two original fixture pages and routes supplied by Folio. The application does not ingest external documents, store personal learning data, configure third-party analytics or publish a deployment. `learning.example.invalid` is a reserved placeholder origin, not a deployment address. A robots exclusion is only a crawler hint; it provides no access control.

## Scope and dependencies

The fixture enables the existing preferences, answer, print, search, archives, tags and mind-map options. This is wiring for the minimal runnable site, not a completed recreation of any reference feature. Source inventory F-002, reference matrix F-001, and browser/visual/review infrastructure F-041 through F-044 must still meet their own acceptance gates before substantive UI work and completion claims.

The setup reuses the upstream `demo` configuration pattern at `90453c0a893ecd93c6b22a9fd987d5fefbd58875`, not its content, identity, social links or analytics configuration. New fixture content is original and covered by the repository MIT license.

## Initial validation

The initial independent cloud checkout used Node 24.24.0 and Bun 1.4.4. Frozen installation, formatting, lint, documentation checks, and the production build passed. Astro checked 238 files with 0 errors, 0 warnings and 7 existing hints. The build generated 12 HTML pages, including the reading and generated browsing routes. The package dry-run retained 359 entries (1,259,287 compressed bytes; 3,275,441 unpacked bytes).

The build still reports the existing prose-selector performance warning, a large mind-map client chunk, and optional missing i18n/404 content notices. None of these messages were hidden or the checks weakened.

Browser acceptance is **BLOCKED** in the initial cloud run: the managed preview daemon exited before it exposed a reachable page. A successful build is not a browser pass. Before accepting F-004, a reviewer must open the fixture in a supported browser environment, perform and record the required interactions and screenshots, review the exact commit, and check CI. F-001/F-002 prerequisites and F-041 through F-044 remain separately open.

## Rollback

Revert the F-004 commit on `learning-site` as one unit and rerun the existing repository gates. No production data or deployment changes are involved. Build output, dependencies and generated Astro state remain ignored.

## F-005 public exchange contract preparation

The build-time consumer in `src/lib/archive-adapter.ts` accepts an exact, complete byte map for exchange version 0.1.0, supplied with an independently trusted manifest SHA-256, a dataset version, and the explicit public audience. A package cannot declare itself trusted. This is an offline boundary check, not source permission adjudication.

The reader validates the seven table bytes, strict UTF-8 JSONL, unique identifiers, canonical URL syntax, cross-record references, exact resource-scoped rights, delivered blob hashes, and half-open byte spans. It rejects non-public packages, missing or unknown fields, an unsupported version, malformed or unreferenced bytes, omitted-body pointers, and derived occurrences without the required grants. Limits are 128 MiB aggregate input, 16 MiB per table, 1 MiB per row, 64 KiB for the manifest, 100,000 files and rows, and JSON nesting depth 32; oversized packages require a later bounded streaming design rather than weakened checks. Occurrence processing has a separate 256 MiB cumulative work budget: each distinct blob-and-byte-interval hash and each needed UTF-8 validation charge their byte length before processing. Identical byte spans reuse hash and successful text proofs within one owned package snapshot; every occurrence still checks its own claimed digest, source and rights. A binary proof does not establish UTF-8 validity. Callers may optionally supply a smaller, nonnegative integer `maxOccurrenceSpanWorkBytes` in the third argument of the validator for constrained consumers; the fixed upper bound cannot be increased. This operational consumer bound may reject packages that the producer's wire schema can otherwise describe. It does not change the wire schema, accept untrusted packages, or authorize source access.

Catalog titles and decoded canonical URL paths use the Unicode 15.0.0 printable repertoire: categories `C*` and `Z*` are excluded, except U+0020 SPACE. The complete table comes from pinned official Unicode data, with its license and reproduction command recorded in `THIRD-PARTY-LICENSES.md`. It is independent of Node's installed ICU version. This is a conservative consumer compatibility policy: the 148,998 admitted code points are common to the observed Python 3.12 / Unicode 15.0 and Python 3.13 / Unicode 15.1 producers; the latter has 627 additional printable code points which this reader deliberately does not admit in these two fields. The producer runtimes have not thereby been made identical. Newer characters need an explicit contract review rather than implicit admission after a runtime upgrade. Ordinary labels, source bodies, permission checks, code-point length limits and the wire schema keep their existing rules.

The existing decoded and NFKC-normalized URL path checks both use that fixed repertoire; all existing delimiter, path-segment and canonical-encoding restrictions remain. Unicode's [normalization stability policy](https://www.unicode.org/policies/stability_policy.html) preserves normalized results for characters already assigned in the selected version. No Unicode normalization is applied to a source body or returned title.

The returned projection contains only frozen public metadata and eligibility flags, not source body text, asset bytes, or an executable component. Treat all labels as text. An included blob is not automatically eligible for search or publication beyond its grants. The consumer does not open files, access a source URL, parse Markdown, render HTML or math, create an index, change a learning record, persist data, or activate a package. F-006 owns file staging and atomic activation; later rendering and search work retains its own permission and safety gates. Private personal-study data is outside this public entry point.

Run the original synthetic unit and negative tests with the existing Node 24 dependency setup:

```sh
node --test tests/archive-adapter.test.ts tests/archive-unicode15.test.ts
bun run check
bun run lint
bun run format:check
```

The public tests construct original synthetic inputs with reserved `example.invalid` URLs. The producer-side reference contract and its original test package are independently replayed in a private cloud test environment; do not copy private producer files or real study materials to this public fork. The cross-repository replay and acceptance evidence must correspond to the exact producer version and consumer commit. No reference screenshot is asserted for this non-UI work. The F-004 dependency, independent acceptance, and all applicable visual/CI gates remain in force.

Rollback: revert only this contract reader, its synthetic test file, and this documentation section. No imported data, stored content or previous application configuration is changed.

## F-007 application content schema

The root application's `src/content.config.ts` now composes the existing Starlight `docsSchema` and Folio `folioSchema` through `src/lib/learning-content-schema.ts`. The publishable theme schema and all its defaults remain unchanged. Original local pages have the same parsed fields and defaults as before; they acquire no invented source, author, date, category or count.

Imported front matter uses a complete optional group. If one of these five fields is present, all five must be present:

| Field | Meaning |
| --- | --- |
| `sourceId` | The original document ID in the validated exchange package. |
| `sourceUrl` | The exact HTTPS source locator, without credentials, query or fragment; it is not fetched. |
| `datasetVersion` | The independently pinned dataset version. |
| `categoryPath` | Every assigned root-to-leaf path, represented as an array of arrays of stable category IDs. Multiple memberships remain separate. An empty outer array means no assigned categories in that snapshot. |
| `questionCount` | The number of distinct registered question IDs with an occurrence in this document in this dataset, or `null` when unavailable or ineligible. It is not the original document's total question count. Zero means no registered question identities, not an assertion that the source contains no questions. |

All imported entries must explicitly set `pagefind: false`. A front matter field is not publication or search permission, and this change does not connect imported records to a search index. The later renderer and search work must independently satisfy their own source and permission gates. Manual local pages keep Starlight's original `pagefind` behavior.

`projectArchiveDocumentMetadata(files, pin, documentId)` reruns the original F-005 validator against the complete owned input bytes and an independently obtained pin before mapping an included document. It rejects omitted or absent documents and returns only frozen metadata, never body bytes, assets, an executable component, or invented front matter. It preserves all assigned paths, counts repeated occurrences of one question only once, and uses `null` for the count when the document has no verified full-text eligibility. This application consumer limits one document to 64 assigned paths and 64 levels per path; larger valid wire packages are rejected for explicit follow-up rather than silently truncated. F-006 staging does not automatically activate an Astro collection through this helper.

The original synthetic tests compare the composed schema with the actual previous schema, exercise the original wire validator, and cover complete and partial metadata, public/private and hash/version boundaries, multiple categories, duplicate occurrences, unknown counts, and both category limits. Run:

```sh
node --test tests/archive-adapter.test.ts tests/learning-content-schema.test.ts
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler --allowImportingTsExtensions --types node,astro/client src/content.config.ts src/lib/learning-content-schema.ts tests/learning-content-schema.test.ts
```

The explicit TypeScript invocation is necessary because the inherited root `tsconfig.json` includes theme files, not application files or these tests. TypeScript 6 requires `--ignoreConfig` when files are supplied directly. The dedicated workflow also runs the unchanged repository gates, package dry-run and original application build. This is non-UI work: no new reference screenshots, browser sessions, source downloads, study records, deployment or full Issue acceptance are claimed. F-005 and the original browser/visual prerequisites remain open.

Rollback: restore the previous `src/content.config.ts` and remove this schema helper, its tests, its dedicated workflow and this documentation section together. There is no stored-data migration or change to theme-package defaults.

## F-010 archive reading links

A validated Markdown link to the exact source URL of an available document opens its sibling reading page in the current archive. Anchor-only links, alternate source URLs, queries, fragments, and destinations with no matching readable document keep the source href allowed by the importer. Catalog-only and question-structure records do not become reading targets. The route does not fetch a destination or guess a source alias.

For the original examples, run `FOLIO_ARCHIVE_LINK_FIXTURE=1 bun run build` and open `/fixtures/archive/doc-math/` in the preview. The normal fixture keeps its original manifest and text. The archive reading link workflow supplies identical synthetic input to the fixed parent and candidate and records browser screenshots for both. The reference website is outside this evidence. To revert the feature, revert the reading link commit.

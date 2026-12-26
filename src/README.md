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

## F-008 archive route plan

`planArchiveRoutes(files, pin, legacyAliases?)` validates the complete pinned public exchange before assigning local addresses. Included documents keep their exact `sourceUrl`, `documentId`, and source path hierarchy under the app-owned `/archive-content/` prefix. Omitted documents have no local route and remain in the plan's `withheld` list with their delivery status.

Local paths use one trailing slash, NFC Unicode, and URL-encoded segments. A canonical path without its final slash is recorded as an alias. A caller may explicitly supply a verified old local path under `/posts/` for an included document. That alias is recorded with and without a trailing slash. Existing app roots remain reserved. Case, NFC and slash collisions across supplied locators or legacy paths fail the entire plan, even if the source host differs. A malformed alias also fails the plan. Source paths and legacy aliases use the same archive printable-character check, including after compatibility normalization.

Each included document records one stable `question-<questionId>` fragment per distinct registered question. Its sorted occurrence IDs preserve repeated appearances. A later renderer must bind those IDs to the rendered exercise and run the deep-link browser checks. This planner does not create pages, redirects or clickable links, or authorize a publication.

Run the route and inherited exchange/schema tests before integrating a rendered source:

```sh
node --test tests/archive-adapter.test.ts tests/learning-content-schema.test.ts tests/archive-route-map.test.ts
```

The source hierarchy and anchors have preceding reference observations in the fork's PR #59. A browser pass for this planner's future materialized pages, F-005/F-007 integration and full F-008 acceptance remain pending. To revert this stage, remove the route planner, its synthetic tests, its workflow and this section together.

## F-010 archive link and asset audit

`auditArchiveLinks(files, pin, references, legacyAliases?)` reads the same complete pinned public snapshot as F-008, then returns a report for explicitly supplied references. Each reference identifies an included source document and its extracted link value. A relative value is resolved against that document's verified source URL. Catalog source paths retain their trailing-slash spelling, independently of local route aliases. Only known included document routes and registered question anchors are returned as planned local URLs. Missing, ambiguous, omitted, malformed and unverified external links are reported by index with a review state. Query strings and unregistered fragments are held for review. Asset fragments, including empty fragment markers, are held because the catalog cannot verify an embedded view or media segment. The report excludes the original submitted link strings.

The asset inventory records all catalog assets, including omitted, unlinked and unindexable items. It carries the source URL, source indexing status, delivery state, media type and verified blob digest when supplied under the public contract. Shared source locators are marked ambiguous even without incoming references. Unindexable source locators remain visible for review. An included SVG awaits sanitation and every other included asset awaits media validation. The local asset URL remains empty during this stage. A catalog URL is metadata and must not be used as a fallback for a blocked or omitted asset.

`auditArchiveMarkdown(files, pin, legacyAliases?)` adds a bounded CommonMark pass over the same verified snapshot. It reads only included UTF-8 `text/markdown` whose individual rights explicitly grant `parse_body`. The pass uses the locked Markdown parser already in the dependency graph to read links, images, autolinks and definitions without compiling Markdown, HTML or MDX. Frontmatter and code are excluded. Raw HTML nodes are counted for review, and unsupported media, absent grants, invalid text and limits remain visible per document. The scanner allows 128 KiB per body, 4 MiB across bodies and at most 20,000 references. A document whose reference count would exceed the remaining budget has no partial reference result.

Both audit APIs return decisions and input order or reference kinds. They exclude original submitted references and body text. The Markdown pass covers CommonMark syntax and keeps any raw HTML in review, with no implied coverage of MDX, GFM-only additions or markup created during rendering. Index positions let the caller reconcile results privately. The audit performs no fetching, publishing, redirect creation or activation. External media permission, actual byte validation, sanitation and visual acceptance remain part of F-010. Tests use only original synthetic documents and reserved domains.

```sh
node --test tests/archive-adapter.test.ts tests/learning-content-schema.test.ts tests/archive-unicode15.test.ts tests/archive-route-map.test.ts tests/archive-link-audit.test.ts
```

Revert the audit and its tests, and restore the F-008 helper boundary and asset projection to remove this stage.

### Static PNG proof

`auditArchivePngAssets(files, pin)` verifies the public package again and audits its owned, digest-verified PNG bytes. Only included PNGs with an individual `parse_body` grant are decoded. The gate checks the signature, chunk framing and checksums, dimensions and absence of animation markers before using the existing locked Sharp decoder. Sharp performs a full decode followed by a metadata-stripped sRGB PNG re-encode. The report records the original proof, re-encoded digest and size, and output dimensions. No bytes or local asset URL are returned.

The scan allows 4 MiB per input, 16 MiB of inputs per run, 4,096 pixels per axis, 4 million pixels per image, 12 million pixels and 256 decode attempts per run. Invalid framing, rejected decodes, animated PNGs, unsupported media, missing grants and depleted budgets produce separate review states. The size and digest describe a derived proof under the pinned toolchain. The original package and approved grants are unchanged. Other raster formats, SVG sanitation, resource serving and browser evidence remain open. No third-party graphic is used in the tests. Revert the PNG audit stage to remove this additional proof while retaining the previous link audit.

### Static SVG proof

`auditArchiveSvgAssets(files, pin)` uses the same pinned public package and each SVG asset's individual `parse_body` grant. A strict XML parser and an allowlist rebuild a small static profile with an explicit viewport, groups, geometric primitives, direct colors and escaped title or description text. Only the source and sanitized digests, output length, element count and status leave the audit.

The profile holds document types, extra processing instructions, foreign namespaces, styles, scripts, foreign resources, animation and malformed XML. Input is limited to 128 KiB per file, 4 MiB and 128 scans per run, and 1,024 elements and 32 nested levels per drawing. This proof stage does not render or serve media. Actual rendering, broader SVG features and browser evidence remain open. A rollback may revert this stage independently of the preceding Markdown and PNG audits.

### Approved derivative release plan

`prepareArchiveMediaRelease(files, archivePin, releaseBytes, mediaReleasePin)` prepares in-memory build artifacts after validation of an independent release receipt and the public exchange. A receipt binds each approval to the package, asset, version, original digest, transform profile and expected output digest. It records explicit permission to redistribute the derivative and the approval's evidence identifier. Supply the receipt pin from an independent trusted approval source.

Eligible PNG and static SVG are regenerated using the existing media proof gates. A file receives a content-addressed path under `/archive-media/` once the output matches its approved digest. Duplicate files share that path. The release output is capped at 16 MiB. Missing or mismatched approvals, held package rights and failed proofs leave the asset without a local URL. Include the result in a build only after checking the route namespace and the deployment's media policy. This step does not install routes, activate a package or expose a browser endpoint. Removing this release stage preserves the proof-only audit entry points.

### Synthetic media browser preview

The opt-in fixture uses the approved-media plan to emit one original PNG and one original static SVG at their content-addressed paths. The preview links those two releases and displays the held record without an image or link. Set `FOLIO_ARCHIVE_MEDIA_FIXTURE=1` only for a synthetic fixture build. The default build has neither the preview page nor either media endpoint. The fixture runs with synthetic bytes and test approval receipts.

The GitHub-hosted media workflow builds the exact parent, the default candidate and the opt-in candidate. It reuses the fixed F041 Playwright harness for desktop and mobile in both themes. The test checks decoded pixels' dimensions, response MIME and byte digests, both direct image links, refresh, and a 404 for the known digest of the distinct unapproved SVG. Original screenshots, traces, checksums and source identities are kept in the run artifact. The contact sheet is ordered desktop light, desktop dark, mobile light, mobile dark. The before capture is of the actual parent route absence. Reference-site capture and production archive integration remain open. Revert the fixture stage to preserve the in-memory release plan without mounted example routes.

### Browser-checked local reading-link route

A validated Markdown link to the exact source URL of an available document opens its sibling reading page in the current archive. Anchor-only links, alternate source URLs, queries, fragments, and destinations with no matching readable document keep the source href allowed by the importer. Catalog-only and question-structure records do not become reading targets. The route does not fetch a destination or guess a source alias.

For the original examples, run `FOLIO_ARCHIVE_LINK_FIXTURE=1 bun run build` and open `/fixtures/archive/doc-math/` in the preview. The normal fixture keeps its original manifest and text. The archive reading link workflow supplies identical synthetic input to the fixed parent and candidate and records browser screenshots for both. The reference website is outside this evidence. To revert the feature, revert the reading link commit.

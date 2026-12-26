# Current archive homepage

English | [中文](learning-site-homepage.md)

## Scope

`HomePage.astro` and `StudyStats.astro` provide the learning application's actual homepage using the existing theme shell, paper-and-ink palettes and verified F-011 data model. Counts describe registered documents, categories, occurrences and distinct question IDs in the current public package. They are neither copied source-site totals nor the complete number of questions in bodies or personal study progress.

This is a homepage candidate. Reference evidence, parent PRs, F-044 and independent acceptance retain their gates; this implementation does not close Issue #12.

## Actual current storage

At build time, `src/lib/homepage-view.ts` calls `readCurrentHomepageData`, which calls the real F-006 read-only entry. The directory remains a server environment value and does not enter client code, HTML or error copy.

```sh
FOLIO_HOME_STORE_DIRECTORY=/absolute/private/store bun run build
```

The directory must satisfy the importer's existing private Linux store rules and be prepared through the separate import/activation process. The homepage does not create, import, activate or clean a library and does not access source URLs.

The output binds the immutable version observed during this build, with the version and build-observation scope shown on the page. A later current switch does not automatically change published static HTML; rebuild and validate the deployment. Withdrawal and historical rollback remain under F-039. An old build is not continuous live permission evidence.

## Empty states and statistics

| State | Page meaning | Numbers |
| --- | --- | --- |
| Environment variable absent | No library connected | Unavailable dashes |
| Valid store with no current | Connected but not activated | Unavailable dashes |
| Activated valid empty package | All four registered-record counts are zero | Actual `0` values |
| Activated nonempty package | Registered current public records | Revalidated model values |
| Invalid path, corrupt store or failed validation | Build failure | No fabricated zero counts or error snapshot |

Occurrences count separately while multiple appearances of one question still contribute one registered question. A document without registered questions is not proven to contain none. The contract has no trustworthy update timestamp, so recent updates remain unavailable; versions and document names are not converted into dates.

## Category entries and in-page navigation

The homepage displays root-category cards and an unclassified-document group from the same validated observation. Cards reach existing category details on this page. Child, parent and return links use native fragments with keyboard activation, target focus, browser history and mobile scrolling. They introduce neither client-side state nor unverified imported-document URLs.

Each category distinguishes counts including children from directly assigned records. A document may contribute to multiple root cards, so their sum is not a global total; the totals above still use the deduplicated data model. Empty categories retain their names and actual zeroes. Unclassified documents remain in the global totals, and zero registered questions does not prove that their bodies contain none. A valid package with no categories or unclassified documents shows an empty state; a missing current observation remains unavailable.

Astro text interpolation displays category labels without evaluation or raw HTML. Fragment addresses use only validated category IDs; no source URLs, removed historical IDs or invented document titles appear. Existing parser and aggregation work caps remain in force for large packages.

## Real learning entry

The original reading-sample link reaches the existing `/fixtures/reading/` page and explicitly distinguishes that sample from the imported archive. Browser tests actually click it, check the destination heading and return home. Imported documents without accepted rendering and routes do not receive invented URLs from their IDs.

The existing theme shell owns site navigation. Parallel rendering, other material entries and unified navigation work will join through normal later integration; this homepage does not duplicate a Header or importer.

## Tests and captures

Original fixtures use reserved `example.invalid` URLs and actually invoke F-006 activation in temporary private directories. Four modes build separately so an inactive store cannot masquerade as an empty package. New unit tests cover real storage, bad paths, corrupted-catalog rejection and absence of filesystem paths in output. Existing data/import regressions remain in force.

```sh
node --test tests/archive-*.test.* tests/learning-home-data.test.ts tests/homepage-view.test.ts
bun run format:check
bun run lint
bun run check
bunx astro check --tsconfig tsconfig.homepage.json
bun run check:docs
npm pack --dry-run --workspace packages/starlight-theme-folio
bun run build
```

`homepage-ui.yml` runs these gates in independent cloud environments, then exercises all four real store states on desktop/mobile and light/dark configurations. It checks out fixed F-041 commit `5ddcf75ae142aec851d478121a8789b47d8fe6da` into the sibling `harness` directory and reuses its browser version, traffic boundary and consecutive original-capture mechanism. Candidate tests live in `tests/e2e/homepage.spec.ts`. Local replay therefore needs that explicit sibling harness rather than an unpinned replacement test directory.

Captures retain the candidate commit, source digests, real fixture pin, original stabilization samples and traces, including palette choice, refresh and navigation states. Public artifacts contain only original synthetic material. The author inspects original images, followed by an independent agent; implementation is not self-acceptance.

The category scenario actually activates root cards, two child levels, parents, an empty category and the unclassified entry. It checks direct/subtree counts, overlapping-document deduplication, target focus and history, with original operation captures in every desktop/mobile and light/dark project. The other three store states reject fabricated category entries.

## Reference and rollback boundaries

Existing homepage reference evidence reaches only index/navigation observation. Two capture calls timed out and produced no usable full homepage image. This document does not publish restricted source-site addresses or content, confuse other-page failures with homepage observations, or substitute candidate captures for external reference evidence. Reference-equivalence acceptance remains blocked.

Revert the homepage components, server bridge, homepage MDX, focused tests, workflow and documentation to restore the previous homepage. The existing data model, importer, stored versions and activation history remain intact; this work package performs no deployment or material deletion.

## Integrated application homepage

The composed candidate preserves the public data model and real statistics. A splash layout combines an original two-column hero, one four-count strip, four existing route entries, categories and recent updates. Narrow screens use one column. The illustration is an original decorative layout, not a copied reference image. The permitted reference homepage was observed; its evidence remains private and no source-site address or real study content is published. The integrated candidate needs its own actual run and captures, not an inherited pass.

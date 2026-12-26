# Public homepage catalog data

English | [中文](learning-site-home-data.md)

## Scope and dependencies

The F-011 data foundation is in `src/lib/learning-home-data.ts`. The existing F-005 validator already supplies global row counts. This module adds category aggregation, deduplication of repeated questions, unclassified contributions, explicit interpretation of missing registered questions, and public catalog differences between independently validated snapshots. It does not generate a homepage, category cards or learning links, and does not create routes, indexes, timestamps or content permissions.

Independent input reuses the complete original-byte, pin, field, rights, reference and span checks in `validateArchiveExchange`. The current-store entry calls F-006 `readCurrentArchive` directly, retaining its Linux private-store, descriptor-anchored no-follow reads, immutable versions and revalidation. A caller-created catalog object is not accepted as permission evidence.

## Two entry points

`buildHomepageData` accepts a complete byte Map and independently trusted pin, returning `source: "validated-input"`. It previews that snapshot without activating it or asserting that it is the current stored version.

```js
import {
  buildHomepageData,
  readCurrentHomepageData,
} from "../../src/lib/learning-home-data.ts";

const preview = buildHomepageData(files, trustedPin, {
  compareFrom: { files: previousFiles, pin: previousTrustedPin },
});
const current = await readCurrentHomepageData({
  storeDirectory: "/srv/folio-private-store",
  maxAggregationWork: 100_000,
});
```

`readCurrentHomepageData` only reads an existing store and returns `source: "observed-current"`. The result binds the immutable version observed and revalidated during that read. Another writer switching current later does not turn the returned model into the new version. Call again for a new observation; an old object is not a continuous live view. Optional comparison input and work configuration are validated and owned before the first asynchronous wait.

A valid empty store returns `status: "no-active-archive"`, with `snapshot`, `totals` and `categories` set to `null`. An activated package that actually contains zero records instead returns `status: "available"` and zero counts. A missing, corrupted or invalid F-006 store raises an error; it does not become an empty homepage.

## Statistical denominator

Counts describe only records registered in the validated public package. They are not source-site totals, personal study progress or the complete number of questions in bodies.

| Field | Denominator and meaning |
| --- | --- |
| `totals.documents` | Distinct document IDs, including approved public catalog-only, blocked and unresolved metadata |
| `totals.categories` | Registered category nodes, including empty categories |
| `totals.occurrences` | Registered occurrence IDs; repeated appearances of a question count separately |
| `totals.uniqueQuestions` | Registered question IDs; the same question across documents or categories counts once |
| `documentsWithoutOccurrences` | Documents with no registered occurrence; not proof that their bodies contain no questions |
| `fulltextIneligibleDocuments` | Documents without current full-text index eligibility in the catalog projection; not a fetch-failure count |
| `unregisteredQuestionTotal` | Always `null`; unregistered question totals are not inferred |

Every aggregation retains sorted `documentIds`, `occurrenceIds` and `questionIds`, so counts are traceable to contributors. `deliveryCounts` retains all five delivery states and zero values. `untitledDocumentIds` identifies missing titles without inventing names. Category labels remain public metadata to handle as text, never as HTML.

## Category deduplication

`direct` counts a document's explicitly registered category assignments. `subtree` counts the union of the node and its descendants. Relationships come from IDs already checked by F-005 for references and cycles, not inferred from titles, URLs or paths.

A document assigned to a parent and child, or to several children of the same parent, appears once in that parent's `subtree`. A question with multiple occurrences or documents is deduplicated by question ID while occurrence IDs remain separate. Valid membership across different roots is preserved, so root-card counts cannot be summed into a global total.

`unclassified` retains documents without category membership and all their contributions, including notes without registered questions and metadata records. Category output is flat and retains `parentId`, `childCategoryIds` and `rootCategoryIds`. Deep parent chains are traversed iteratively rather than expanded into recursively nested objects.

## Missing time and snapshot comparison

Exchange version `0.1.0` contains no document update timestamp. `recentUpdates` therefore returns `status: "unavailable"`, `reason: "no-timestamps-in-exchange-v0.1.0"`, and `null` for `items` and `sortOrder`. Date-like dataset versions are not converted into timestamps or a recency order. A future UI must display this unavailable state accurately.

Optional `compareFrom` requires another complete public package and its own independently trusted pin. `comparison` explicitly sets `scope: "public-document-metadata"` and `chronologicalOrder: "not-inferred"`; it compares the two catalogs selected by the caller. Category-ID and asset-ID arrays use set semantics, so row ordering or array ordering does not manufacture document changes.

The result provides added document IDs still in the current package, current changed IDs with changed field names, and count deltas. Removed documents contribute only a count; their IDs, old titles and old source URLs are not resurfaced. Historical withdrawal policy remains F-039. No old values are returned, and body differences are not inspected. A body can change while the public catalog fields remain equal; an empty metadata-change list therefore does not prove unchanged bodies or establish recent updates.

## Work and errors

Aggregation has a fixed default cap of `1_000_000` work units. `maxAggregationWork` may tighten but never enlarge it. Category initialization, occurrence indexing, parent-chain visits, document and occurrence aggregation attempts, and comparison fields and array members charge the budget. `aggregationWork` records actual consumption and the selected maximum; it is an auditable operation budget, not a time or memory guarantee.

The original F-005 package-size, row-count, JSON-depth and span-work limits remain unchanged. A valid but densely classified package can still exceed this module's additional budget; that is not a reason to weaken the wire contract. Unknown configuration, invalid limits and excess aggregation raise code-only `HomepageDataError` values. Package and store failures retain their original validator error types. Submitted bodies, paths and URLs are not emitted as error explanations.

Output is owned and recursively frozen. Later input-byte mutation cannot change returned statistics. Mutating a comparison package or work option during an asynchronous read cannot replace the already checked snapshot. Neither entry accesses source URLs; the current-store entry does not write current, history or activation records.

## Verification and applicable pages

Public tests reuse the repository's original synthetic package builder. New cases cover multiple roots, overlapping parent/child assignments, repeated questions across documents, unclassified records, empty nodes, unknown question totals, absent timestamps, independent comparison pins, work limits and deep parent chains. Actual filesystem tests activate packages through F-006 before reading current statistics. They distinguish an empty store from an empty package, observe a later activation, preserve current bytes and reject a tampered stored catalog.

```sh
node --test tests/archive-*.test.* tests/learning-home-data.test.ts
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit \
  --target ES2022 --module ESNext --moduleResolution bundler \
  --allowImportingTsExtensions --allowJs --strict --skipLibCheck --types node \
  src/lib/learning-home-data.ts tests/learning-home-data.test.ts
bun run format:check
bun run lint
bun run check
bun run check:docs
bun run build
```

The explicit TypeScript check covers application code and its focused tests that the root `tsconfig.json` does not yet include. Existing Astro and repository checks still run. The existing `archive-import.yml` workflow is extended to this data module and retains importer regressions and the failing-pipeline control. Applicable pages continue to use the fixed F-041 browser tests, screenshot and trace mechanism.

This is a data work package; pages remain the existing original synthetic application. Passing applicable pages does not prove rendered homepage statistics, reachable learning links, real imported material or reference-site equivalence. Homepage UI, reference captures, F-044, parent PRs and actual account approvals retain independent acceptance. This module does not close F-011.

## Rollback

Revert this data module, its focused tests, workflow extension and documentation entries while retaining the original F-006 entry and checks. The module performs no deployment, activation, current update or data deletion. Historical store rollback still requires its separate recovery and authorization process; a data projection cannot substitute for it.

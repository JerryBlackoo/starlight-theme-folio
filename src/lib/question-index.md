# F-017 partial: public question source locators

This app adapter replays F005's current exact **public** exchange validation
with the caller's independently trusted snapshot pin. The F009 reading view
is unchanged. The projection provides stable producer question IDs, primary
occurrence IDs, all registered source occurrences, exact document ID/version,
source URL and byte span/digest, and snapshot version/manifest digest.
Repeated placements are preserved even when their original blobs match.
Neither IDs nor source spans assert a semantic deduplication or total number
of questions in the original corpus.

The current v0.1 producer wire has no per-question revision, type, stem,
option, material, child-question, answer or explanation roles. They are
explicitly null, never inferred from an occurrence span. No body text is
returned; `exerciseRenderable: false` prevents treating a locator-only record
as an answer-ready exercise. Dataset/source versions are kept separate; a
future typed, revised producer contract and migration review are required for
full T-017 acceptance. Question/occurrence counts are registered identities in
the exact snapshot, not official or actual unique questions.

This is a non-UI, source-locator contract stage, not a rendered question page,
runtime/private-personal application, public indexing permission, or screenshot
claim. Private input and relabel-only attempts remain rejected by F005. Tests
use original synthetic data only.

Run `node --experimental-strip-types --test tests/question-index.test.ts` on
the exact pinned F005/F009 dependency stack. Rollback: remove this additive
projection and its tests; no importer, data store, route, or renderer is
modified. Full #18 acceptance remains open.

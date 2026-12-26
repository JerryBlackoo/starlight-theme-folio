# F-031 question search fixture

Run the learning-site application from its root with `bun run dev`. Open
`/fixtures/question-search/` and type `函数`, `2027`, or `x^2 - 1`.
Click the result to open a source occurrence at its stable anchor in
`/fixtures/question-bank/`. A separate factored expression is indexed independently.
The fixture rows and all prompts are original synthetic samples; year labels are
filter examples, not historical examination evidence. Private archive bodies are
not loaded or published. No correctness, semantic equality or source deduplication
is asserted.

The minimal public search index is constructed only from explicitly allowed,
source-provided, self-authored fixture records. Search text is normalized for
case and whitespace; two-character Chinese substring queries work. Formula
queries match exact literals after removing matching outer delimiters, whitespace,
typographic minus and single exponent braces. No symbolic equivalence or evaluation
is attempted. Occurrence IDs are distinct, including repeated question identities.
The search module is separate from the F-017 locator-only projection, and a future
reviewed typed producer adapter can supply approved fields without inferring
question content from source spans. Existing Pagefind article search is unchanged.

Run `node --experimental-strip-types --test tests/question-search.test.ts`.
Rollback: remove the additive modules, two fixture pages and scoped test; no
common navigation, importer, private store, archive body or article search is changed.

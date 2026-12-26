# F-017 explicit source-provided study records

The public producer v0.1 locator projection in `question-index.ts` is preserved.
Its prompt, type, options, answer, explanation and revision remain explicitly
unavailable; an occurrence span never implies those roles.

`question-study.ts` defines the separate `QuestionStudyRecord` contract and
exports `createQuestionStudyFixture()`: seven original, self-authored
teaching examples (single choice, multiple choice, true/false, fill,
subjective, proof and programming). The fixture includes each complete
plain-text original, exact source digest, version, question and occurrence
IDs, and byte span. Prompt, option IDs and text, source answer text, optional
source explanation and the author's explicit typed option/boolean values
are usable directly by a practice or search component. A missing explanation
is null. Source values are supplied, not independently judged or generated
from a locator; subjective/proof/programming text is never executed.
The fixture-only origin and reserved non-fetchable source names distinguish
these examples from actual archive data.

The function takes no external input. It is browser-safe and returns
immutable records and exact pointers. It does not expose a public/private
archive admission, source download, arbitrary conversion, markup rendering,
semantic deduplication, grading or real exam question claim. Future typed
public producer data must be admitted and explicitly bound to the original
roles; the existing v0.1 exchange cannot be relabeled into this fixture.

Use the exact pinned application dependencies and run:

```sh
node --experimental-strip-types --test tests/question-index.test.ts tests/question-study.test.ts
```

The first suite proves the locator-only legacy path still rejects private
relabeling and unbound extra fields. The study suite rehashes the original
source bytes, validates span/role/identity retention and verifies basic
contract usability. The UI interaction, scoring, persistence and search
interfaces are separate tasks. A practice UI should reveal the source answer,
explanation and full original only in its appropriate answer/review state.
No private data, source articles, external
assets or real study corpus are included.

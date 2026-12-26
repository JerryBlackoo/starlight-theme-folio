# Basic local wrong-question review queue

The original review queue uses the same browser-local IndexedDB
LearningStorage and exact original fixture identities as the wrongbook. It
reads only open mistakes, binds their latest stored incorrect attempt to the
exact question/revision/occurrence, and holds unknown identities rather than
inferring a source. Eligible items are ordered by their existing update time.
No seeds are written by the app.

The actual original source question and source link are shown; each retry is
recorded with the existing storage transaction and actual attempt time.
A literal supplied fixture answer match resolves the exact open mistake;
a different canonical nonnegative integer is recorded as a different source
answer, while nonliteral expressions remain ungraded and the mistake remains
open. No source correctness, mathematical equivalence, generated answer,
automatic schedule, FSRS, deletion, cloud sync or program execution is
claimed. Before a retry the current mistake and latest attempt are re-read;
this single-browser basic flow does not promise cross-tab conflict resolution.

The page uses only the two original wrongbook source fixtures. Existing
real local records without an exact fixture source stay held. No private data
is uploaded or indexed; the static route excludes Pagefind and is noindex.
The browser test seeds only isolated original fixture attempts using the
existing storage adapter, then verifies an actual review retry and wrongbook
state in that same local store.

~~~sh
bun install --frozen-lockfile
bun run build
bun run preview
~~~

Open /mistakes/ and use the local review queue at /fixtures/review-queue/.

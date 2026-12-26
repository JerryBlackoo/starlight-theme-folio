# Original fixture answer card

The isolated /fixtures/question-summary/ page reuses the exact original
question grading component from the source answer practice page. It adds a
small answer card in the same theme: actual completed-check/reveal progress,
each question's current state, submitted response and listed source answer
summary, and navigation to each actual question (and back to the card).

The summary listens to actual form events after source-response checks and
does not implement a competing grading system. It counts checked or revealed
source responses, not academic correctness. Input changes/retry clear the
previous status and answer summary. Reload starts a fresh synthetic session.
Unrevealed source responses are not exposed in the summary. Source and
attempt values are inserted as text, never executed or persisted. No changes
are made to the separate practice lifecycle, storage, grading or importer.

Original self-authored fixtures only; the page uses no external data or assets
and is excluded from Pagefind with noindex. This is not a privacy/authentication
boundary or a complete answer storage system.

~~~sh
bun install --frozen-lockfile
bun run build
bun run preview
~~~

The focused answer-card browser workflow opens the real candidate page,
submits/resets original fixture responses, checks progress and summary, and
clicks actual question anchors. Original screenshot evidence is retained.
No full reference parity or academic answer validation claimed.

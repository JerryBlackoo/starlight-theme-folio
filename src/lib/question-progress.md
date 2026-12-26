# Answer overview

The source-answer practice page shows a question index, a count of checked responses and each current result. A question becomes checked when its explicit source response is revealed after comparison or sent to self-review. A match means a match against the supplied source value. A freeform response remains pending until the learner marks it Understood. Choosing Needs review keeps it pending.

Only the current checked questions show their source answers in the overview. Editing or retrying clears that question's result and source answer. The original practice page owns the current session, and a full reload clears the overview. Question links use stable original fixture IDs.

Run `bun install --frozen-lockfile`, `bun run build` and `bun run preview`, then open `/fixtures/question-grading/`. Revert the overview commit to restore the earlier grading page. The workflow records the actual original fixture before and after the change. Real archive ingestion, persistent attempts and the reference-site comparison have separate acceptance.

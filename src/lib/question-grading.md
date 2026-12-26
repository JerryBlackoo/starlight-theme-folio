# Basic original source answer interaction

The isolated original fixture page at /fixtures/question-grading/ uses the
explicit F-017 study records. It does not change the practice-session state
machine, existing reading fixture or data importer.

- Single choice, multiple choice and true/false compare only the option IDs or
  boolean value explicitly supplied by that original. Multiple choice uses
  exact set membership; response order is irrelevant, no partial credit.
- Fill input compares source text after trimming surrounding whitespace. A
  nonliteral response goes to self-review rather than being marked
  mathematically wrong; no semantic or formula-equivalence checking.
- Subjective, proof and programming reveal the source response and available
  explanation for self-assessment. No program evaluation, grading model or
  automatic correctness claim. Missing explanation is explicitly unavailable.
- The response and self-assessment are in-memory page interactions only.
  Changes or retry clear prior feedback. Source answers are initially absent
  from visible DOM and inserted as plain text only after a check/reveal.
  This is a public synthetic fixture, not a secrecy or access-control gate;
  it is excluded from Pagefind and marked noindex. No private corpus is used.

Run the original synthetic route with the current application's frozen
dependencies:

~~~sh
bun install --frozen-lockfile
node --experimental-strip-types --test tests/question-grading.test.ts
bun run build
bun run preview
~~~

The focused hosted browser workflow uses the pinned existing capture harness
on desktop and mobile, records the exact candidate and retains original
screenshots. It exercises actual controls and source-answer states; it is
not a complete site/reference parity or real exam correctness claim.

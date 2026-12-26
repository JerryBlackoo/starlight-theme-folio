# F-034 basic vocabulary workstation

Open `/fixtures/word-atlas/` after `bun run dev`. Select either original sample
book and a study goal; filter English words, Chinese meanings or original sample
sentences. Choose a word, reveal/hide its definition, mark known or review again,
and undo the last rating. Local browser storage restores the fixture book, goal
and manual ratings. Progress is based on only the six original synthetic words.

The reference's public first-use UI currently shows a wordbook selection and four
day/minute presets. A current reversible 7-day → 14-day selection changed the
displayed 60/7 values to 40/14, then the original selection was restored without
starting a plan. This original implementation uses the same simple goal concept,
not the reference's FSRS-7 or undisclosed wordbook/frequency data. No real personal
vocabulary, copyrighted corpus entries, external voice service, due dates,
cross-day scheduling, account sync or backup integration is included. The sample
goal is a simple count divided by days, not a memory model.

Run `node --experimental-strip-types --test tests/vocabulary-fixture.test.ts`.
The scoped hosted browser smoke verifies a preset, search, reveal, marking,
undo and local reload restoration, and preserves one screenshot. Rollback removes
the additive fixture files; the shared learning store and theme are not changed.

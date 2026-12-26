import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultVocabularyState,
  findFixtureWords,
  rateFixtureWord,
  restoreVocabularyState,
  vocabularyOverview,
} from "../src/lib/vocabulary-fixture.ts";

test("explicit book/search with no-match; empty book is not fabricated", () => {
  assert.equal(findFixtureWords("core", "").length, 3);
  assert.equal(findFixtureWords("practice", "steady").length, 1);
  assert.equal(findFixtureWords("core", "港口")[0].word, "harbor");
  assert.deepEqual(findFixtureWords("practice", "lantern"), []);
});

test("manual mark, review and one-action undo primitives change scoped progress", () => {
  const state = defaultVocabularyState();
  const marked = rateFixtureWord(state, "core-lantern", "known");
  assert.equal(vocabularyOverview(marked).known, 1);
  const again = rateFixtureWord(marked, "core-lantern", "again");
  assert.equal(vocabularyOverview(again).again, 1);
  const undone = rateFixtureWord(again, "core-lantern", null);
  assert.deepEqual(undone, state);
  assert.equal(rateFixtureWord(state, "untrusted", "known"), state);
});

test("local fixture snapshot validation, plan selection and unknown rating rejection", () => {
  const raw = JSON.stringify({
    book: "practice",
    goal: 14,
    ratings: { "practice-steady": "known", outside: "known", "core-weave": "invalid" },
  });
  const restored = restoreVocabularyState(raw);
  assert.equal(restored.book, "practice");
  assert.equal(vocabularyOverview(restored).minutes, 40);
  assert.equal(vocabularyOverview(restored).known, 1);
  assert.deepEqual(Object.keys(restored.ratings), ["practice-steady"]);
  assert.deepEqual(restoreVocabularyState("not-json"), defaultVocabularyState());
});

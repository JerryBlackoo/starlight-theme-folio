import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildQuestionSearchIndex,
  normalizeQuestionLatex,
  searchQuestionIndex,
} from "../src/lib/question-search.ts";
import { questionFixtureIndex, questionSearchFixture } from "../src/lib/question-search-fixture.ts";

const ids = (query: string) =>
  searchQuestionIndex(questionFixtureIndex, query).map(row => row.questionId);

test("literal formula variants find the expanded example but not the factorization", () => {
  assert.equal(normalizeQuestionLatex("$x^{2} − 1$"), "x^2-1");
  assert.deepEqual(ids("x^2 - 1"), ["fixture-expanded"]);
  assert.deepEqual(ids("\\(x^{2} - 1\\)"), ["fixture-expanded"]);
  assert.deepEqual(ids("(x-1)(x+1)"), ["fixture-factored"]);
  assert.deepEqual(ids("X^2-1"), []);
});

test("two-character Chinese, year, subject and empty/no-match queries", () => {
  assert.deepEqual(ids("函数"), ["fixture-expanded", "fixture-factored"]);
  assert.deepEqual(ids("数学 2027"), ["fixture-factored"]);
  assert.deepEqual(ids("链表"), ["fixture-linked-list"]);
  assert.deepEqual(ids("not in fixture"), []);
  assert.deepEqual(ids(""), []);
  assert.deepEqual(ids("x".repeat(257)), []);
});

test("unknown/restricted and locator-only inputs are omitted before indexing", () => {
  const row = questionSearchFixture[0];
  assert.deepEqual(buildQuestionSearchIndex([{ ...row, searchAllowed: false }]), []);
  assert.deepEqual(buildQuestionSearchIndex([{ ...row, sourceProvided: false }]), []);
});

test("deep links use stable source occurrence IDs; repeated origins are preserved", () => {
  const row = questionSearchFixture[0];
  const index = buildQuestionSearchIndex([
    row,
    { ...row, occurrenceId: "expanded-second", documentId: "fixture-second-source" },
  ]);
  assert.equal(index.length, 2);
  assert.equal(index[0].href, "/fixtures/question-bank/#question-expanded-one");
  assert.equal(index[1].href, "/fixtures/question-bank/#question-expanded-second");
  assert.equal(index[0].questionId, index[1].questionId);
  assert.throws(() => buildQuestionSearchIndex([row, row]), /duplicate/);
  assert.throws(() => buildQuestionSearchIndex([{ ...row, occurrenceId: "../unsafe" }]), /Invalid/);
});

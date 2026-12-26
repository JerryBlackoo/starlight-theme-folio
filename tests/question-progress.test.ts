import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeQuestionProgress } from "../src/lib/question-progress.ts";
import type { QuestionProgressStatus } from "../src/lib/question-progress.ts";

test("counts sources checked, different and awaiting self-review separately", () => {
  const statuses = new Map<string, QuestionProgressStatus>([
    ["one", "match"],
    ["two", "different"],
    ["three", "pending-review"],
    ["four", "self-assessed"],
    ["five", "unchecked"],
  ]);
  assert.deepEqual(summarizeQuestionProgress(statuses.values()), {
    total: 5,
    checked: 4,
    match: 1,
    different: 1,
    pendingReview: 1,
    selfAssessed: 1,
  });
  statuses.set("three", "self-assessed");
  statuses.set("one", "unchecked");
  assert.deepEqual(summarizeQuestionProgress(statuses.values()), {
    total: 5,
    checked: 3,
    match: 0,
    different: 1,
    pendingReview: 0,
    selfAssessed: 2,
  });
});

test("an empty question list has no checked or reviewed records", () => {
  assert.deepEqual(summarizeQuestionProgress([]), {
    total: 0,
    checked: 0,
    match: 0,
    different: 0,
    pendingReview: 0,
    selfAssessed: 0,
  });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PRACTICE_RESPONSE_LIMIT,
  canSubmitPracticeAttempt,
  createBasicPracticeRecords,
  createPracticeAttempt,
  reducePracticeAttempt,
  summarizePracticeAttempts,
} from "../src/lib/practice-attempt.ts";

const records = createBasicPracticeRecords();
test("practice uses two original source-provided records with stable versions", () => {
  assert.deepEqual(
    records.map(record => record.questionType),
    ["fill-blank", "subjective"]
  );
  for (const record of records) {
    assert.equal(record.origin, "self-authored-fixture");
    assert.equal(record.sourceProvided, true);
    const attempt = createPracticeAttempt(record);
    assert.equal(attempt.questionId, record.id);
    assert.equal(attempt.questionRevision, record.questionRevision);
    assert.equal(attempt.phase, "idle");
    assert.equal(canSubmitPracticeAttempt(attempt), false);
  }
});

test("edit, submit and retry preserve response and never assign a grade", () => {
  const start = createPracticeAttempt(records[0]);
  const edit = reducePracticeAttempt(start, { type: "edit", value: "12 " });
  assert.equal(edit.phase, "answering");
  assert.equal(edit.draft, "12 ");
  assert.equal(start.draft, "");
  const sent = reducePracticeAttempt(edit, { type: "submit" });
  assert.equal(sent.phase, "submitted");
  assert.equal(sent.draft, "12 ");
  assert.equal("grade" in sent, false);
  assert.equal(reducePracticeAttempt(sent, { type: "submit" }), sent);
  assert.equal(reducePracticeAttempt(sent, { type: "edit", value: "new" }), sent);
  const retry = reducePracticeAttempt(sent, { type: "retry" });
  assert.equal(retry.phase, "idle");
  assert.equal(retry.draft, "");
  assert.equal(retry.attemptNumber, 2);
  assert.equal(retry.questionId, sent.questionId);
  assert.equal(retry.questionRevision, sent.questionRevision);
});

test("blank and oversized attempts are not submitted", () => {
  const start = createPracticeAttempt(records[0]);
  const blank = reducePracticeAttempt(start, { type: "edit", value: "  " });
  assert.equal(reducePracticeAttempt(blank, { type: "submit" }), blank);
  assert.equal(
    reducePracticeAttempt(start, { type: "edit", value: "x".repeat(PRACTICE_RESPONSE_LIMIT + 1) }),
    start
  );
  assert.equal(reducePracticeAttempt(start, { type: "retry" }), start);
});

test("summary counts only submitted records and keeps other records isolated", () => {
  const first = createPracticeAttempt(records[0]);
  const second = createPracticeAttempt(records[1]);
  const edited = reducePracticeAttempt(first, { type: "edit", value: "12" });
  const sent = reducePracticeAttempt(edited, { type: "submit" });
  assert.deepEqual(summarizePracticeAttempts([sent, second]), { total: 2, submitted: 1 });
  assert.equal(second.draft, "");
  assert.deepEqual(
    summarizePracticeAttempts([reducePracticeAttempt(sent, { type: "retry" }), second]),
    { total: 2, submitted: 0 }
  );
});

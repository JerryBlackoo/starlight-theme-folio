import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyPracticeAttempt,
  PRACTICE_RESPONSE_LIMIT,
  updatePracticeAttempt,
} from "../src/lib/practice-attempt.ts";

test("edit, submit and redo preserve the exact response and prevent repeat submission", () => {
  const draft = updatePracticeAttempt(emptyPracticeAttempt, {
    type: "edit",
    response: " My note ",
  });
  assert.deepEqual(draft, { phase: "answering", response: " My note " });
  const submitted = updatePracticeAttempt(draft, { type: "submit" });
  assert.deepEqual(submitted, { phase: "submitted", response: " My note " });
  assert.strictEqual(updatePracticeAttempt(submitted, { type: "submit" }), submitted);
  assert.strictEqual(
    updatePracticeAttempt(submitted, { type: "edit", response: "changed" }),
    submitted
  );
  assert.strictEqual(updatePracticeAttempt(submitted, { type: "redo" }), emptyPracticeAttempt);
  assert.deepEqual(emptyPracticeAttempt, { phase: "idle", response: "" });
});

test("blank, whitespace and oversized responses cannot be submitted", () => {
  assert.strictEqual(
    updatePracticeAttempt(emptyPracticeAttempt, { type: "submit" }),
    emptyPracticeAttempt
  );
  const whitespace = updatePracticeAttempt(emptyPracticeAttempt, { type: "edit", response: " " });
  assert.strictEqual(updatePracticeAttempt(whitespace, { type: "submit" }), whitespace);
  assert.strictEqual(updatePracticeAttempt(whitespace, { type: "redo" }), whitespace);
  assert.deepEqual(updatePracticeAttempt(whitespace, { type: "edit", response: "" }), {
    phase: "idle",
    response: "",
  });
  assert.strictEqual(
    updatePracticeAttempt(emptyPracticeAttempt, {
      type: "edit",
      response: "a".repeat(PRACTICE_RESPONSE_LIMIT + 1),
    }),
    emptyPracticeAttempt
  );
});

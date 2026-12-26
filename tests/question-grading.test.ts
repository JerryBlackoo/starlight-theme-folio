import assert from "node:assert/strict";
import { test } from "node:test";
import { createQuestionStudyFixture } from "../src/lib/question-study.ts";
import { compareSourceResponse } from "../src/lib/question-grading.ts";

const rows = createQuestionStudyFixture();
const byType = (type: (typeof rows)[number]["questionType"]) =>
  rows.find(q => q.questionType === type)!;

test("single answer uses only a listed source option and refuses invalid or empty responses", () => {
  const q = byType("single-choice");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["B"] }), "match");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["A"] }), "different");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: [] }), "incomplete");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["X"] }), "unavailable");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["A", "B"] }), "unavailable");
});

test("multiple choice exact set ignores order, never duplicates or missing selections", () => {
  const q = byType("multiple-choice");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["C", "A"] }), "match");
  assert.equal(compareSourceResponse(q, { kind: "choice", optionIds: ["A"] }), "different");
  assert.equal(
    compareSourceResponse(q, { kind: "choice", optionIds: ["A", "B", "C"] }),
    "different"
  );
  assert.equal(
    compareSourceResponse(q, { kind: "choice", optionIds: ["A", "A", "C"] }),
    "unavailable"
  );
  assert.equal(compareSourceResponse(q, { kind: "boolean", value: true }), "unavailable");
});

test("boolean choice compares the explicit boolean source value", () => {
  const q = byType("true-false");
  assert.equal(compareSourceResponse(q, { kind: "boolean", value: true }), "match");
  assert.equal(compareSourceResponse(q, { kind: "boolean", value: false }), "different");
  assert.equal(compareSourceResponse(q, { kind: "boolean", value: null }), "incomplete");
});

test("fill permits trimmed literal comparison, otherwise requests self-review", () => {
  const q = byType("fill-blank");
  assert.equal(compareSourceResponse(q, { kind: "text", text: " 12 " }), "match");
  assert.equal(compareSourceResponse(q, { kind: "text", text: "6+6" }), "self-review");
  assert.equal(compareSourceResponse(q, { kind: "text", text: "12.0" }), "self-review");
  assert.equal(compareSourceResponse(q, { kind: "text", text: "" }), "incomplete");
});

test("subjective, proof and programming always self-review, including inert source-like strings", () => {
  for (const t of ["subjective", "proof", "programming"] as const) {
    const q = byType(t);
    assert.equal(
      compareSourceResponse(q, { kind: "text", text: q.answer.sourceText }),
      "self-review"
    );
    assert.equal(compareSourceResponse(q, { kind: "text", text: "" }), "self-review");
    assert.equal(
      compareSourceResponse(q, { kind: "text", text: "throw new Error('never evaluated')" }),
      "self-review"
    );
  }
});

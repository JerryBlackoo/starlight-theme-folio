/** Actual authored plain-text fixture only; no source network or archive input. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createQuestionStudyFixture } from "../src/lib/question-study.ts";

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

test("all seven real fixture study types retain exact original source roles", () => {
  const rows = createQuestionStudyFixture();
  assert.deepEqual(
    rows.map(q => q.questionType),
    [
      "single-choice",
      "multiple-choice",
      "true-false",
      "fill-blank",
      "subjective",
      "proof",
      "programming",
    ]
  );
  for (const q of rows) {
    assert.equal(q.origin, "self-authored-fixture");
    assert.equal(q.sourceProvided, true);
    assert.equal(q.contentStatus, "SOURCE_PROVIDED");
    assert.equal(q.exerciseRenderable, true);
    assert.equal(
      q.sourceOriginal,
      [
        "Prompt: " + q.prompt,
        ...q.options.map(o => o.id + ". " + o.text),
        "Answer: " + q.answer.sourceText,
        ...(q.analysis === null ? [] : ["Explanation: " + q.analysis]),
        "",
      ].join("\n")
    );
    assert.ok(q.prompt.length > 0 && q.answer.sourceText.length > 0);
  }
  assert.ok(rows.some(q => q.analysis === null));
  assert.ok(rows.some(q => q.analysis !== null));
  assert.ok(
    rows.some(q => new TextEncoder().encode(q.sourceOriginal).length > q.sourceOriginal.length)
  );
});

test("stable identities and exact byte locators point to the retained original, not external sources", () => {
  const rows = createQuestionStudyFixture();
  assert.deepEqual(rows, createQuestionStudyFixture());
  assert.equal(new Set(rows.map(q => q.id)).size, rows.length);
  assert.equal(new Set(rows.map(q => q.primaryOccurrenceId)).size, rows.length);
  for (const q of rows) {
    const raw = new TextEncoder().encode(q.sourceOriginal);
    const occurrence = q.occurrences.find(o => o.id === q.primaryOccurrenceId)!;
    assert.ok(occurrence);
    assert.equal(occurrence.questionId, q.id);
    assert.equal(occurrence.sourceVersion, q.questionRevision);
    assert.equal(occurrence.sourceVersion, "fixture-v1-" + sha256(raw));
    assert.equal(occurrence.documentSha256, sha256(raw));
    assert.equal(new URL(occurrence.sourceUrl).hostname, "study-fixture.example.invalid");
    assert.equal(occurrence.sourceSpan.startByte, 0);
    assert.equal(occurrence.sourceSpan.endByte, raw.length);
    assert.equal(
      occurrence.sourceSpan.fragmentSha256,
      sha256(raw.subarray(occurrence.sourceSpan.startByte, occurrence.sourceSpan.endByte))
    );
  }
});

test("explicit source answer types and option identities are available without grading", () => {
  const rows = createQuestionStudyFixture();
  for (const q of rows) {
    if (q.questionType === "single-choice" || q.questionType === "multiple-choice") {
      assert.equal(q.answer.kind, "choice");
      if (q.answer.kind !== "choice") throw new Error("fixture answer type");
      assert.equal(new Set(q.options.map(o => o.id)).size, q.options.length);
      assert.ok(q.answer.optionIds.every(id => q.options.some(option => option.id === id)));
      assert.equal(q.answer.sourceText, q.answer.optionIds.join(", "));
      if (q.questionType === "single-choice") assert.equal(q.answer.optionIds.length, 1);
      else assert.ok(q.answer.optionIds.length > 1);
    } else if (q.questionType === "true-false") {
      assert.deepEqual(q.answer, { kind: "boolean", value: true, sourceText: "True" });
    } else {
      assert.equal(q.answer.kind, "text");
      assert.deepEqual(q.options, []);
    }
  }
});

test("records, source locators, option and answer collections are immutable", () => {
  const rows = createQuestionStudyFixture();
  assert.ok(Object.isFrozen(rows));
  for (const q of rows) {
    assert.ok(Object.isFrozen(q) && Object.isFrozen(q.occurrences) && Object.isFrozen(q.answer));
    assert.ok(q.occurrences.every(o => Object.isFrozen(o) && Object.isFrozen(o.sourceSpan)));
    assert.ok(Object.isFrozen(q.options) && q.options.every(Object.isFrozen));
    if (q.answer.kind === "choice") assert.ok(Object.isFrozen(q.answer.optionIds));
  }
});

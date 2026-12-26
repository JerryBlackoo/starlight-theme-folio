import type { QuestionStudyRecord } from "./question-study.ts";

export type SourceResponse =
  | Readonly<{ kind: "choice"; optionIds: readonly string[] }>
  | Readonly<{ kind: "boolean"; value: boolean | null }>
  | Readonly<{ kind: "text"; text: string }>;

export type SourceComparison = "match" | "different" | "self-review" | "incomplete" | "unavailable";

/**
 * Compare only explicit values supplied by the original fixture. This is not
 * semantic, mathematical or academic grading, and never evaluates user code.
 */
export function compareSourceResponse(
  record: QuestionStudyRecord,
  response: SourceResponse
): SourceComparison {
  if (
    record.origin !== "self-authored-fixture" ||
    !record.sourceProvided ||
    !record.exerciseRenderable
  )
    return "unavailable";

  if (record.questionType === "single-choice" || record.questionType === "multiple-choice") {
    if (record.answer.kind !== "choice" || response.kind !== "choice") return "unavailable";
    if (response.optionIds.length === 0) return "incomplete";
    const available = new Set(record.options.map(option => option.id));
    const chosen = new Set(response.optionIds);
    const supplied = new Set(record.answer.optionIds);
    if (
      chosen.size !== response.optionIds.length ||
      supplied.size !== record.answer.optionIds.length ||
      !supplied.size ||
      [...chosen, ...supplied].some(id => !available.has(id)) ||
      (record.questionType === "single-choice" && (chosen.size !== 1 || supplied.size !== 1))
    )
      return "unavailable";
    return chosen.size === supplied.size && [...chosen].every(id => supplied.has(id))
      ? "match"
      : "different";
  }

  if (record.questionType === "true-false") {
    if (record.answer.kind !== "boolean" || response.kind !== "boolean") return "unavailable";
    if (response.value === null) return "incomplete";
    return response.value === record.answer.value ? "match" : "different";
  }

  if (record.answer.kind !== "text" || response.kind !== "text") return "unavailable";
  if (record.questionType === "fill-blank") {
    const attempt = response.text.trim();
    if (!attempt) return "incomplete";
    // A nonliteral answer can be equivalent. Do not mark it incorrect.
    return attempt === record.answer.sourceText.trim() ? "match" : "self-review";
  }
  // Source response is always available for manual review; no automation for
  // subjective, proof or programming, including an empty initial response.
  return "self-review";
}

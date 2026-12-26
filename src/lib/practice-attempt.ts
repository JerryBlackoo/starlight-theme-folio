/** F-018/F-019: ephemeral practice lifecycle. No scoring or storage. */
import { createQuestionStudyFixture, type QuestionStudyRecord } from "./question-study.ts";

export const PRACTICE_RESPONSE_LIMIT = 4096;
export type PracticePhase = "idle" | "answering" | "submitted";
export type PracticeAttempt = Readonly<{
  questionId: string;
  questionRevision: string;
  phase: PracticePhase;
  draft: string;
  attemptNumber: number;
}>;
export type PracticeAction =
  | Readonly<{ type: "edit"; value: string }>
  | Readonly<{ type: "submit" }>
  | Readonly<{ type: "retry" }>;

/** The first practice view handles only the original text-response fixtures. */
export function createBasicPracticeRecords(): readonly QuestionStudyRecord[] {
  return Object.freeze(
    createQuestionStudyFixture().filter(
      record =>
        record.origin === "self-authored-fixture" &&
        record.sourceProvided &&
        record.exerciseRenderable &&
        (record.questionType === "fill-blank" || record.questionType === "subjective")
    )
  );
}

export function createPracticeAttempt(
  record: Pick<QuestionStudyRecord, "id" | "questionRevision">
): PracticeAttempt {
  return Object.freeze({
    questionId: record.id,
    questionRevision: record.questionRevision,
    phase: "idle",
    draft: "",
    attemptNumber: 1,
  });
}

export function canSubmitPracticeAttempt(attempt: PracticeAttempt): boolean {
  return (
    attempt.phase === "answering" &&
    attempt.draft.length <= PRACTICE_RESPONSE_LIMIT &&
    attempt.draft.trim().length > 0
  );
}

export function reducePracticeAttempt(
  attempt: PracticeAttempt,
  action: PracticeAction
): PracticeAttempt {
  switch (action.type) {
    case "edit": {
      if (attempt.phase === "submitted" || action.value.length > PRACTICE_RESPONSE_LIMIT)
        return attempt;
      if (action.value === attempt.draft) return attempt;
      return Object.freeze({
        ...attempt,
        draft: action.value,
        phase: action.value.trim() ? "answering" : "idle",
      });
    }
    case "submit":
      return canSubmitPracticeAttempt(attempt)
        ? Object.freeze({ ...attempt, phase: "submitted" })
        : attempt;
    case "retry":
      if (attempt.phase === "idle" && !attempt.draft) return attempt;
      return Object.freeze({
        ...attempt,
        phase: "idle",
        draft: "",
        attemptNumber: attempt.attemptNumber + 1,
      });
  }
}

export function summarizePracticeAttempts(attempts: Iterable<PracticeAttempt>) {
  let total = 0;
  let submitted = 0;
  for (const attempt of attempts) {
    total += 1;
    if (attempt.phase === "submitted") submitted += 1;
  }
  return Object.freeze({ total, submitted });
}

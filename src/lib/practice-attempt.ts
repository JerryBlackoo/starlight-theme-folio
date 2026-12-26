export type PracticeAttempt = Readonly<{
  phase: "idle" | "answering" | "submitted";
  response: string;
}>;

export type PracticeAction =
  | Readonly<{ type: "edit"; response: string }>
  | Readonly<{ type: "submit" | "redo" }>;

export const PRACTICE_RESPONSE_LIMIT = 2000;

export const emptyPracticeAttempt: PracticeAttempt = Object.freeze({ phase: "idle", response: "" });

export function updatePracticeAttempt(
  attempt: PracticeAttempt,
  action: PracticeAction
): PracticeAttempt {
  switch (action.type) {
    case "edit": {
      if (
        attempt.phase === "submitted" ||
        action.response === attempt.response ||
        action.response.length > PRACTICE_RESPONSE_LIMIT
      ) {
        return attempt;
      }
      return { phase: action.response ? "answering" : "idle", response: action.response };
    }
    case "submit":
      return attempt.phase === "answering" && attempt.response.trim()
        ? { phase: "submitted", response: attempt.response }
        : attempt;
    case "redo":
      return attempt.phase === "submitted" ? emptyPracticeAttempt : attempt;
  }
}

export type QuestionProgressStatus =
  | "unchecked"
  | "match"
  | "different"
  | "pending-review"
  | "self-assessed";

export function summarizeQuestionProgress(statuses: Iterable<QuestionProgressStatus>) {
  const counts: Record<QuestionProgressStatus, number> = {
    unchecked: 0,
    match: 0,
    different: 0,
    "pending-review": 0,
    "self-assessed": 0,
  };
  let total = 0;
  for (const status of statuses) {
    counts[status]++;
    total++;
  }
  return {
    total,
    checked: total - counts.unchecked,
    match: counts.match,
    different: counts.different,
    pendingReview: counts["pending-review"],
    selfAssessed: counts["self-assessed"],
  };
}

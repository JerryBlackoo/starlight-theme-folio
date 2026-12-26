// Original synthetic source pointers, not a resolver for actual private sources.
export const wrongbookFixtureSources = [
  {
    questionId: "synthetic-wrongbook-sum",
    contentRevision: "fixture-review-v1",
    occurrenceId: "synthetic-wrongbook-sum-occ1",
    href: "/fixtures/wrongbook-source/#sum",
    prompt: "Add 2 and 3.",
    sourceAnswer: "5",
  },
  {
    questionId: "synthetic-wrongbook-difference",
    contentRevision: "fixture-review-v1",
    occurrenceId: "synthetic-wrongbook-difference-occ1",
    href: "/fixtures/wrongbook-source/#difference",
    prompt: "Subtract 2 from 9.",
    sourceAnswer: "7",
  },
] as const;

export function findWrongbookFixtureSource(
  questionId: string,
  contentRevision: string,
  occurrenceId: string | null
) {
  return wrongbookFixtureSources.find(
    row =>
      row.questionId === questionId &&
      row.contentRevision === contentRevision &&
      row.occurrenceId === occurrenceId
  );
}

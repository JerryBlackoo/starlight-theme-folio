import type { LearningStorage, MistakeRecord } from "./storage.ts";

/** Exact original synthetic source records only. No source text is inferred from a mistake. */
export type ReviewSource = Readonly<{
  questionId: string;
  contentRevision: string;
  occurrenceId: string;
  href: string;
  prompt: string;
  sourceAnswer: string;
}>;

export type ReviewQueueItem = ReviewSource &
  Readonly<{
    latestAttemptId: string;
    updatedAt: number;
  }>;

export type ReviewQueue = Readonly<{
  openCount: number;
  heldCount: number;
  items: readonly ReviewQueueItem[];
}>;

function exactSource(
  sources: readonly ReviewSource[],
  questionId: string,
  contentRevision: string,
  occurrenceId: string | null
): ReviewSource | undefined {
  const matches = sources.filter(
    source =>
      source.questionId === questionId &&
      source.contentRevision === contentRevision &&
      source.occurrenceId === occurrenceId
  );
  return matches.length === 1 ? matches[0] : undefined;
}

async function bindMistake(
  store: LearningStorage,
  row: MistakeRecord,
  sources: readonly ReviewSource[]
): Promise<ReviewQueueItem | undefined> {
  if (row.state !== "open" || !Number.isSafeInteger(row.updatedAt)) return undefined;
  const attempt = await store.getAttempt(row.latestAttemptId);
  if (
    !attempt ||
    attempt.questionId !== row.questionId ||
    attempt.contentRevision !== row.contentRevision ||
    attempt.result !== "incorrect" ||
    attempt.submittedAt !== row.updatedAt
  )
    return undefined;
  const source = exactSource(sources, row.questionId, row.contentRevision, attempt.occurrenceId);
  if (!source) return undefined;
  return Object.freeze({
    ...source,
    latestAttemptId: row.latestAttemptId,
    updatedAt: row.updatedAt,
  });
}

/** FIFO by existing update time, no scheduled repetition, ranking or deletion. */
export async function loadReviewQueue(
  store: LearningStorage,
  sources: readonly ReviewSource[]
): Promise<ReviewQueue> {
  const open = (await store.listMistakes()).filter(row => row.state === "open");
  const items: ReviewQueueItem[] = [];
  for (const row of open) {
    try {
      const item = await bindMistake(store, row, sources);
      if (item) items.push(item);
    } catch {
      // Unavailable or invalid local identity is held, not promoted.
    }
  }
  items.sort(
    (a, b) =>
      a.updatedAt - b.updatedAt ||
      (a.questionId < b.questionId ? -1 : a.questionId > b.questionId ? 1 : 0)
  );
  return Object.freeze({
    openCount: open.length,
    heldCount: open.length - items.length,
    items: Object.freeze(items),
  });
}

export type RetryOutcome = "matched" | "different" | "ungraded" | "empty" | "stale";

/**
 * Record an explicit retry through the existing transaction. A literal
 * original answer match resolves this exact known fixture mistake; a different
 * canonical nonnegative integer is source-different. Other expressions are
 * ungraded (no mathematical equivalence claim). All attempts use actual time.
 */
export async function submitReviewRetry(
  store: LearningStorage,
  sources: readonly ReviewSource[],
  item: ReviewQueueItem,
  response: string
): Promise<RetryOutcome> {
  const text = response.trim();
  if (!text) return "empty";
  const current = await store.getMistake(item.questionId, item.contentRevision);
  if (!current) return "stale";
  const bound = await bindMistake(store, current, sources);
  if (
    !bound ||
    bound.latestAttemptId !== item.latestAttemptId ||
    bound.occurrenceId !== item.occurrenceId ||
    bound.updatedAt !== item.updatedAt
  )
    return "stale";
  const submittedAt = Date.now();
  if (submittedAt <= bound.updatedAt) return "stale";
  const canonical = /^(0|[1-9][0-9]*)$/u;
  const outcome =
    text === bound.sourceAnswer
      ? "matched"
      : canonical.test(text) && canonical.test(bound.sourceAnswer)
        ? "different"
        : "ungraded";
  await store.saveAttempt({
    attemptId: "review-" + crypto.randomUUID(),
    questionId: bound.questionId,
    contentRevision: bound.contentRevision,
    occurrenceId: bound.occurrenceId,
    response,
    result: outcome === "matched" ? "correct" : outcome === "different" ? "incorrect" : "ungraded",
    submittedAt,
  });
  return outcome;
}

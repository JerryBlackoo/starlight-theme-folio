/** F-017 partial: public wire v0.1 question identities and exact source occurrences.
 * This is a locator-only projection, not a question parser or deduplicator.
 */
import { ArchiveContractError, validateArchiveExchange } from "./archive-adapter.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";

export type QuestionOccurrence = Readonly<{
  id: string;
  questionId: string;
  documentId: string;
  sourceUrl: string;
  sourceVersion: string;
  sourceSpan: Readonly<{ startByte: number; endByte: number; fragmentSha256: string }>;
}>;

export type QuestionLocatorRecord = Readonly<{
  id: string;
  primaryOccurrenceId: string;
  knowledgePointIds: readonly string[];
  occurrences: readonly QuestionOccurrence[];
  /** Wire v0.1 contains no question-level revision or typed content roles. */
  questionRevision: null;
  questionType: null;
  prompt: null;
  options: null;
  sharedMaterial: null;
  subquestions: null;
  answer: null;
  analysis: null;
  contentStatus: "STRUCTURE_UNAVAILABLE_IN_WIRE_V0_1";
  exerciseRenderable: false;
}>;

const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Revalidate the exact public input under its independently trusted snapshot pin.
 * No caller-provided catalog or body text can choose a question/answer role.
 * Snapshot versions are kept separate; only the producer claims a question ID.
 */
export function projectArchiveQuestionIndex(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin
) {
  const catalog = validateArchiveExchange(input, pin);
  if (catalog.audience !== "public") throw new ArchiveContractError("question-index-audience");

  const sources = new Map(catalog.documents.map(d => [d.id, d] as const));
  const groups = new Map<string, QuestionOccurrence[]>();
  for (const row of catalog.occurrences) {
    // Defense in depth: a question locator is never exposed for an omitted
    // or non-indexable body. F005 already verifies its exact span and rights.
    const doc = sources.get(row.documentId);
    if (!doc?.bodyIncluded || !doc.fulltextEligible) {
      throw new ArchiveContractError("question-index-source");
    }
    const value: QuestionOccurrence = Object.freeze({
      id: row.id,
      questionId: row.questionId,
      documentId: row.documentId,
      sourceUrl: doc.sourceUrl,
      sourceVersion: doc.resourceVersion,
      sourceSpan: Object.freeze({
        startByte: row.startByte,
        endByte: row.endByte,
        fragmentSha256: row.fragmentSha256,
      }),
    });
    const group = groups.get(row.questionId);
    if (group) group.push(value);
    else groups.set(row.questionId, [value]);
  }

  const questions: QuestionLocatorRecord[] = catalog.questions
    .map(q => {
      const occurrences = groups.get(q.id);
      if (!occurrences?.some(row => row.id === q.primaryOccurrenceId)) {
        throw new ArchiveContractError("question-index-primary");
      }
      return Object.freeze({
        id: q.id,
        primaryOccurrenceId: q.primaryOccurrenceId,
        knowledgePointIds: Object.freeze([...q.knowledgePointIds]),
        occurrences: Object.freeze([...occurrences].sort(byId)),
        questionRevision: null,
        questionType: null,
        prompt: null,
        options: null,
        sharedMaterial: null,
        subquestions: null,
        answer: null,
        analysis: null,
        contentStatus: "STRUCTURE_UNAVAILABLE_IN_WIRE_V0_1",
        exerciseRenderable: false,
      });
    })
    .sort(byId);

  return Object.freeze({
    schemaVersion: "folio.public-question-locators/v1" as const,
    wireSchemaVersion: catalog.schemaVersion,
    datasetVersion: catalog.datasetVersion,
    manifestSha256: catalog.manifestSha256,
    audience: "public" as const,
    /** Counts are registered producer identities, never full-corpus totals. */
    registeredQuestionCount: questions.length,
    registeredOccurrenceCount: catalog.occurrences.length,
    questions: Object.freeze(questions),
  });
}

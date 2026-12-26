/**
 * F-017 explicit study contract. The built-in source is entirely self-authored.
 * This module is browser-safe and is not an archive importer or HTML renderer.
 */
import type { QuestionOccurrence } from "./question-index.ts";

export type QuestionType =
  | "single-choice"
  | "multiple-choice"
  | "true-false"
  | "fill-blank"
  | "subjective"
  | "proof"
  | "programming";

export type QuestionOption = Readonly<{ id: string; text: string }>;

export type QuestionSourceAnswer =
  | Readonly<{ kind: "choice"; optionIds: readonly string[]; sourceText: string }>
  | Readonly<{ kind: "boolean"; value: boolean; sourceText: string }>
  | Readonly<{ kind: "text"; sourceText: string }>;

export type QuestionStudyOccurrence = QuestionOccurrence & Readonly<{ documentSha256: string }>;

/**
 * Explicit source roles only. SOURCE_PROVIDED here means supplied by the
 * original self-authored fixture, not asserted correct or available in v0.1.
 * The original is plain text; callers must not inject it as executable markup.
 */
export type QuestionStudyRecord = Readonly<{
  id: string;
  questionRevision: string;
  questionType: QuestionType;
  primaryOccurrenceId: string;
  occurrences: readonly QuestionStudyOccurrence[];
  prompt: string;
  options: readonly QuestionOption[];
  answer: QuestionSourceAnswer;
  analysis: string | null;
  sourceOriginal: string;
  sourceProvided: true;
  origin: "self-authored-fixture";
  contentStatus: "SOURCE_PROVIDED";
  exerciseRenderable: true;
}>;

type FixtureDefinition = Readonly<{
  slug: string;
  questionType: QuestionType;
  prompt: string;
  options: readonly QuestionOption[];
  answer: QuestionSourceAnswer;
  analysis: string | null;
  sourceOriginal: string;
  documentSha256: string;
}>;

// Each complete plain-text original has its own fixed SHA-256. Tests rehash the
// retained originals and independently check their source spans and exact roles.
// These are authored teaching examples, not downloaded exam/website questions.
const FIXTURE: readonly FixtureDefinition[] = [
  {
    slug: "even",
    questionType: "single-choice",
    prompt: "Which integer is even?",
    options: [
      {
        id: "A",
        text: "3",
      },
      {
        id: "B",
        text: "4",
      },
      {
        id: "C",
        text: "7",
      },
    ],
    answer: {
      kind: "choice",
      optionIds: ["B"],
      sourceText: "B",
    },
    analysis: "Four is divisible by two.",
    sourceOriginal:
      "Prompt: Which integer is even?\nA. 3\nB. 4\nC. 7\nAnswer: B\nExplanation: Four is divisible by two.\n",
    documentSha256: "599ae73b4e36880cefa124a6aaf4dbf4d8ac42c27c5f49851d8155bc935b9015",
  },
  {
    slug: "primes",
    questionType: "multiple-choice",
    prompt: "Choose all prime numbers.",
    options: [
      {
        id: "A",
        text: "2",
      },
      {
        id: "B",
        text: "4",
      },
      {
        id: "C",
        text: "5",
      },
      {
        id: "D",
        text: "9",
      },
    ],
    answer: {
      kind: "choice",
      optionIds: ["A", "C"],
      sourceText: "A, C",
    },
    analysis: "Two and five each have exactly two positive divisors.",
    sourceOriginal:
      "Prompt: Choose all prime numbers.\nA. 2\nB. 4\nC. 5\nD. 9\nAnswer: A, C\nExplanation: Two and five each have exactly two positive divisors.\n",
    documentSha256: "775cbc4e30cba6d36539c41979acd0dcc8cef9910ba47d74f0f4f1fe31c48a35",
  },
  {
    slug: "stack",
    questionType: "true-false",
    prompt: "A stack follows last-in, first-out order.",
    options: [],
    answer: {
      kind: "boolean",
      value: true,
      sourceText: "True",
    },
    analysis: "The most recently pushed item is popped first.",
    sourceOriginal:
      "Prompt: A stack follows last-in, first-out order.\nAnswer: True\nExplanation: The most recently pushed item is popped first.\n",
    documentSha256: "b89f912864218189f84d2b75054bd90efdd108ba340cbf48452487eb82547df3",
  },
  {
    slug: "sum",
    questionType: "fill-blank",
    prompt: "填空：7 + 5 = ___（只写结果）。",
    options: [],
    answer: {
      kind: "text",
      sourceText: "12",
    },
    analysis: null,
    sourceOriginal: "Prompt: 填空：7 + 5 = ___（只写结果）。\nAnswer: 12\n",
    documentSha256: "3ed755f8ddfed94f343713c1135c1f6b4c58901d70e137884ca03728e99d5e28",
  },
  {
    slug: "citation",
    questionType: "subjective",
    prompt: "Name one reason to retain a source citation.",
    options: [],
    answer: {
      kind: "text",
      sourceText: "It lets the reader find the original material.",
    },
    analysis: "Other self-evaluated reasons may be valid.",
    sourceOriginal:
      "Prompt: Name one reason to retain a source citation.\nAnswer: It lets the reader find the original material.\nExplanation: Other self-evaluated reasons may be valid.\n",
    documentSha256: "2e743e0cd473ac09b4428744967a8609bd220f4d24e3c73a22ff25d81bf777ca",
  },
  {
    slug: "even-proof",
    questionType: "proof",
    prompt: "Explain why the sum of two even integers is even.",
    options: [],
    answer: {
      kind: "text",
      sourceText: "Write the integers as 2m and 2n. Their sum is 2(m+n), so it is even.",
    },
    analysis: null,
    sourceOriginal:
      "Prompt: Explain why the sum of two even integers is even.\nAnswer: Write the integers as 2m and 2n. Their sum is 2(m+n), so it is even.\n",
    documentSha256: "4172fb02e27ac06ac3b180658774196eb231bdc6d0bc0931863b1aa38d0b11f5",
  },
  {
    slug: "larger",
    questionType: "programming",
    prompt: "Give pseudocode that returns the larger of two integers.",
    options: [],
    answer: {
      kind: "text",
      sourceText: "if a >= b: return a; otherwise return b",
    },
    analysis: "This is a source explanation only; no program is executed.",
    sourceOriginal:
      "Prompt: Give pseudocode that returns the larger of two integers.\nAnswer: if a >= b: return a; otherwise return b\nExplanation: This is a source explanation only; no program is executed.\n",
    documentSha256: "6ac46eaf323e1b23d0a9e897a411043ff75521d77fb819eb94db25c44d1a12ae",
  },
];

/**
 * A public, original, synthetic teaching fixture. No external input, filesystem,
 * network, hash-calculation dependency, or v0.1 locator-to-content promotion.
 */
export function createQuestionStudyFixture(): readonly QuestionStudyRecord[] {
  return Object.freeze(
    FIXTURE.map(row => {
      const id = "fixture-study-" + row.slug;
      const sourceVersion = "fixture-v1-" + row.documentSha256;
      const primaryOccurrenceId = id + "-occurrence";
      const sourceSpan = Object.freeze({
        startByte: 0,
        endByte: new TextEncoder().encode(row.sourceOriginal).length,
        fragmentSha256: row.documentSha256,
      });
      const occurrence: QuestionStudyOccurrence = Object.freeze({
        id: primaryOccurrenceId,
        questionId: id,
        documentId: id + "-document",
        sourceUrl: "https://study-fixture.example.invalid/" + row.slug + "/",
        sourceVersion,
        documentSha256: row.documentSha256,
        sourceSpan,
      });
      const answer: QuestionSourceAnswer =
        row.answer.kind === "choice"
          ? Object.freeze({ ...row.answer, optionIds: Object.freeze([...row.answer.optionIds]) })
          : Object.freeze({ ...row.answer });
      return Object.freeze({
        id,
        questionRevision: sourceVersion,
        questionType: row.questionType,
        primaryOccurrenceId,
        occurrences: Object.freeze([occurrence]),
        prompt: row.prompt,
        options: Object.freeze(row.options.map(option => Object.freeze({ ...option }))),
        answer,
        analysis: row.analysis,
        sourceOriginal: row.sourceOriginal,
        sourceProvided: true as const,
        origin: "self-authored-fixture" as const,
        contentStatus: "SOURCE_PROVIDED" as const,
        exerciseRenderable: true as const,
      });
    })
  );
}

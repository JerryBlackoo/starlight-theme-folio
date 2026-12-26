/** An explicit, public-fixture-only search projection. Never infer roles from source spans. */
export type QuestionSearchSource = Readonly<{
  questionId: string;
  occurrenceId: string;
  documentId: string;
  sourceVersion: string;
  sourceProvided: boolean;
  origin: "self-authored-fixture";
  searchAllowed: boolean;
  prompt: string;
  options: readonly Readonly<{ text: string }>[];
  latex: readonly string[];
  subject: string;
  year: number | null;
  paper: string | null;
  questionType: string;
  knowledgePointIds: readonly string[];
}>;

export type QuestionSearchEntry = Readonly<{
  questionId: string;
  occurrenceId: string;
  documentId: string;
  sourceVersion: string;
  anchor: string;
  href: string;
  prompt: string;
  searchText: string;
  normalizedLatex: readonly string[];
  subject: string;
  year: number | null;
  paper: string | null;
  questionType: string;
  knowledgePointIds: readonly string[];
}>;

export const questionBankRoute = "/fixtures/question-bank/";
const fixtureId = /^[a-z][a-z0-9-]{0,95}$/;

function normalizeText(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase("en-US").replace(/\s+/gu, " ").trim();
}

/** Literal matching only: trim matching math wrappers, spacing, minus glyph and single
 * exponent-brace spelling. No algebra, evaluation, aliases or variable case folding. */
export function normalizeQuestionLatex(value: string): string {
  let text = value.normalize("NFC").trim();
  for (const [open, close] of [
    ["$$", "$$"],
    ["$", "$"],
    ["\\(", "\\)"],
    ["\\[", "\\]"],
  ]) {
    if (text.length > open.length + close.length && text.startsWith(open) && text.endsWith(close)) {
      text = text.slice(open.length, -close.length);
      break;
    }
  }
  return text
    .replace(/\s+/gu, "")
    .replace(/\u2212/gu, "-")
    .replace(/\^\{([a-zA-Z0-9])\}/g, "^$1");
}

function formulaQuery(query: string) {
  return (
    !/\p{Script=Han}/u.test(query) &&
    (/[\\$^_={}/+*]/.test(query) || /^\([^)]*\)\s*\(/.test(query) || /\d[−-]\d/.test(query))
  );
}

/** Omitted/private/uncertain sources never enter the public search index. This fixture
 * adapter cannot promote a locator-only or privately collected source. */
export function buildQuestionSearchIndex(
  rows: readonly QuestionSearchSource[]
): readonly QuestionSearchEntry[] {
  const seen = new Set<string>();
  const entries: QuestionSearchEntry[] = [];
  for (const row of rows) {
    if (
      row.searchAllowed !== true ||
      row.sourceProvided !== true ||
      row.origin !== "self-authored-fixture"
    ) {
      continue;
    }
    if (
      ![row.questionId, row.occurrenceId, row.documentId].every(id => fixtureId.test(id)) ||
      seen.has(row.occurrenceId)
    ) {
      throw new Error("Invalid or duplicate question occurrence");
    }
    seen.add(row.occurrenceId);
    const anchor = `question-${row.occurrenceId}`;
    entries.push(
      Object.freeze({
        questionId: row.questionId,
        occurrenceId: row.occurrenceId,
        documentId: row.documentId,
        sourceVersion: row.sourceVersion,
        anchor,
        href: `${questionBankRoute}#${anchor}`,
        prompt: row.prompt,
        searchText: normalizeText(
          [
            row.prompt,
            ...row.options.map(option => option.text),
            row.subject,
            row.year?.toString() ?? "",
            row.paper ?? "",
            row.questionType,
            ...row.knowledgePointIds,
          ].join(" ")
        ),
        normalizedLatex: Object.freeze([
          ...new Set(row.latex.map(normalizeQuestionLatex).filter(Boolean)),
        ]),
        subject: row.subject,
        year: row.year,
        paper: row.paper,
        questionType: row.questionType,
        knowledgePointIds: Object.freeze([...row.knowledgePointIds]),
      })
    );
  }
  return Object.freeze(entries);
}

/** Normalized text substring (including two-character Chinese queries), all terms for
 * spaced text, or an exact normalized formula literal. Empty/oversized queries do not scan. */
export function searchQuestionIndex(
  index: readonly QuestionSearchEntry[],
  query: string
): readonly QuestionSearchEntry[] {
  const raw = query.trim();
  if (!raw || raw.length > 256) return [];
  if (formulaQuery(raw)) {
    const normalized = normalizeQuestionLatex(raw);
    return normalized ? index.filter(entry => entry.normalizedLatex.includes(normalized)) : [];
  }
  const terms = normalizeText(raw).split(" ").filter(Boolean);
  return terms.length
    ? index.filter(entry => terms.every(term => entry.searchText.includes(term)))
    : [];
}

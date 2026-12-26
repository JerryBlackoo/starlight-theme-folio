/** Browser runtime for the original, public synthetic practice route. */
import {
  canSubmitPracticeAttempt,
  createBasicPracticeRecords,
  createPracticeAttempt,
  reducePracticeAttempt,
  summarizePracticeAttempts,
  type PracticeAction,
  type PracticeAttempt,
} from "./practice-attempt.ts";
import type { QuestionStudyRecord } from "./question-study.ts";

type Mounted = Readonly<{ root: HTMLElement; dispose: () => void }>;
let mounted: Mounted | undefined;
const records = createBasicPracticeRecords();
const byId = new Map(records.map(record => [record.id, record] as const));

function disconnectPractice() {
  mounted?.dispose();
  mounted = undefined;
}

function controls(root: HTMLFormElement) {
  const input = root.querySelector<HTMLTextAreaElement>("[data-folio-practice-input]");
  const submit = root.querySelector<HTMLButtonElement>("[data-folio-practice-submit]");
  const retry = root.querySelector<HTMLButtonElement>("[data-folio-practice-retry]");
  const state = root.querySelector<HTMLElement>("[data-folio-practice-state]");
  const answer = root.querySelector<HTMLElement>("[data-folio-practice-answer]");
  const answerText = root.querySelector<HTMLElement>("[data-folio-practice-answer-text]");
  const analysis = root.querySelector<HTMLElement>("[data-folio-practice-analysis]");
  const analysisText = root.querySelector<HTMLElement>("[data-folio-practice-analysis-text]");
  if (!input || !submit || !retry || !state || !answer || !answerText || !analysis || !analysisText)
    return null;
  return { input, submit, retry, state, answer, answerText, analysis, analysisText };
}

type Controls = NonNullable<ReturnType<typeof controls>>;
type Card = Readonly<{ element: HTMLFormElement; record: QuestionStudyRecord; ui: Controls }>;

function renderCard(card: Card, attempt: PracticeAttempt) {
  const { element, record, ui } = card;
  const submitted = attempt.phase === "submitted";
  element.dataset.phase = attempt.phase;
  if (ui.input.value !== attempt.draft) ui.input.value = attempt.draft;
  ui.input.disabled = false;
  ui.input.readOnly = submitted;
  ui.submit.disabled = !canSubmitPracticeAttempt(attempt);
  ui.retry.disabled = attempt.phase === "idle" && attempt.draft.length === 0;
  ui.state.textContent = submitted
    ? "Submitted · Compare your response with the source answer."
    : attempt.phase === "answering"
      ? "Writing your response."
      : "Not submitted.";
  ui.answerText.textContent = submitted ? record.answer.sourceText : "";
  ui.analysisText.textContent = submitted ? (record.analysis ?? "") : "";
  ui.answer.hidden = !submitted;
  ui.analysis.hidden = !submitted || record.analysis === null;
}

function clearCard(card: Card) {
  const { element, ui } = card;
  element.dataset.phase = "idle";
  ui.input.value = "";
  ui.input.disabled = true;
  ui.input.readOnly = false;
  ui.submit.disabled = true;
  ui.retry.disabled = true;
  ui.state.textContent = "Not submitted.";
  ui.answer.hidden = true;
  ui.answerText.textContent = "";
  ui.analysis.hidden = true;
  ui.analysisText.textContent = "";
}

/** Idempotent mount for initial page load and Astro client navigation. */
function mountPractice() {
  const root = document.querySelector<HTMLElement>("[data-folio-practice-root]");
  if (!root) {
    disconnectPractice();
    return;
  }
  if (mounted?.root === root) return;
  disconnectPractice();

  const progress = root.querySelector<HTMLElement>("[data-folio-practice-progress]");
  const reset = root.querySelector<HTMLButtonElement>("[data-folio-practice-reset]");
  if (!progress || !reset) return;

  const cards: Card[] = [];
  const seen = new Set<string>();
  for (const element of root.querySelectorAll<HTMLFormElement>("[data-folio-practice-question]")) {
    const id = element.dataset.folioPracticeQuestion;
    const record = id ? byId.get(id) : undefined;
    const ui = controls(element);
    if (
      !record ||
      !ui ||
      seen.has(record.id) ||
      record.questionRevision !== element.dataset.folioPracticeRevision
    )
      return;
    seen.add(record.id);
    cards.push({ element, record, ui });
  }
  if (cards.length !== records.length) return;

  const controller = new AbortController();
  const { signal } = controller;
  const attempts = new Map(cards.map(card => [card.record.id, createPracticeAttempt(card.record)]));
  const updateProgress = () => {
    const { total, submitted } = summarizePracticeAttempts(attempts.values());
    progress.textContent = `${submitted} / ${total} submitted`;
    reset.disabled = !Array.from(attempts.values()).some(
      attempt => attempt.phase !== "idle" || attempt.draft
    );
  };
  const dispatch = (card: Card, action: PracticeAction) => {
    const previous = attempts.get(card.record.id);
    if (!previous) return;
    const next = reducePracticeAttempt(previous, action);
    attempts.set(card.record.id, next);
    renderCard(card, next);
    updateProgress();
  };

  for (const card of cards) {
    const attempt = attempts.get(card.record.id);
    if (attempt) renderCard(card, attempt);
    card.ui.input.addEventListener(
      "input",
      () => dispatch(card, { type: "edit", value: card.ui.input.value }),
      { signal }
    );
    card.element.addEventListener(
      "submit",
      event => {
        event.preventDefault();
        dispatch(card, { type: "submit" });
      },
      { signal }
    );
    card.ui.retry.addEventListener(
      "click",
      () => {
        dispatch(card, { type: "retry" });
        card.ui.input.focus();
      },
      { signal }
    );
  }
  reset.addEventListener(
    "click",
    () => {
      for (const card of cards) dispatch(card, { type: "retry" });
      cards[0]?.ui.input.focus();
    },
    { signal }
  );
  updateProgress();

  mounted = {
    root,
    dispose: () => {
      controller.abort();
      for (const card of cards) clearCard(card);
      attempts.clear();
      progress.textContent = `0 / ${cards.length} submitted`;
      reset.disabled = true;
    },
  };
}

// No durable learner records. Even browser back/forward restoration starts
// with new attempts; subsequent persistence is a separate work package.
document.addEventListener("astro:page-load", mountPractice);
document.addEventListener("astro:before-swap", disconnectPractice);
window.addEventListener("pageshow", mountPractice);
window.addEventListener("pagehide", disconnectPractice);
mountPractice();

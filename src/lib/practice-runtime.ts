import { createQuestionStudyFixture } from "./question-study.ts";
import {
  emptyPracticeAttempt,
  updatePracticeAttempt,
  type PracticeAction,
  type PracticeAttempt,
} from "./practice-attempt.ts";

const questions = new Map(createQuestionStudyFixture().map(question => [question.id, question]));
const attempts = new Map<string, PracticeAttempt>();
let active: { page: HTMLElement; events: AbortController } | undefined;

function detachPractice() {
  active?.events.abort();
  active = undefined;
}

function mountPractice() {
  const page = document.querySelector<HTMLElement>("[data-folio-practice]");
  if (page && active?.page === page) return;
  detachPractice();
  if (!page) return;

  const question = questions.get(page.dataset.folioPractice ?? "");
  const form = page.querySelector<HTMLFormElement>("form");
  const fields = page.querySelector<HTMLFieldSetElement>("fieldset");
  const submit = page.querySelector<HTMLButtonElement>("[data-folio-submit]");
  const redo = page.querySelector<HTMLButtonElement>("[data-folio-redo]");
  const status = page.querySelector<HTMLElement>("[data-folio-attempt-status]");
  const review = page.querySelector<HTMLElement>("[data-folio-practice-review]");
  const sourceAnswer = page.querySelector<HTMLElement>("[data-folio-source-answer]");
  if (!question || !form || !fields || !submit || !redo || !status || !review || !sourceAnswer) {
    return;
  }
  const choices = form.querySelectorAll<HTMLInputElement>("input[type=radio]");
  const freeText = form.querySelector<HTMLTextAreaElement>("textarea");
  const key = question.id + "/" + question.questionRevision;
  const events = new AbortController();
  const options = { signal: events.signal };
  active = { page, events };
  let attempt = attempts.get(key) ?? emptyPracticeAttempt;

  const render = () => {
    const submitted = attempt.phase === "submitted";
    page.dataset.folioAttemptState = attempt.phase;
    fields.disabled = submitted;
    submit.disabled = submitted || !attempt.response.trim();
    redo.hidden = !submitted;
    review.hidden = !submitted;
    sourceAnswer.textContent = submitted ? question.answer.sourceText : "";
    status.textContent = submitted
      ? "Response submitted"
      : attempt.response
        ? "Draft response"
        : "";
    if (freeText && freeText.value !== attempt.response) freeText.value = attempt.response;
    for (const choice of choices) choice.checked = choice.value === attempt.response;
  };
  const dispatch = (action: PracticeAction) => {
    const next = updatePracticeAttempt(attempt, action);
    if (next === attempt) return;
    attempt = next;
    attempts.set(key, next);
    render();
  };

  form.addEventListener(
    "input",
    event => {
      const input = event.target;
      if (
        input instanceof HTMLTextAreaElement ||
        (input instanceof HTMLInputElement && input.type === "radio" && input.checked)
      ) {
        dispatch({ type: "edit", response: input.value });
      }
    },
    options
  );
  form.addEventListener(
    "submit",
    event => {
      event.preventDefault();
      dispatch({ type: "submit" });
    },
    options
  );
  redo.addEventListener(
    "click",
    () => {
      dispatch({ type: "redo" });
      (freeText ?? choices[0])?.focus();
    },
    options
  );
  render();
}

document.addEventListener("astro:before-swap", detachPractice);
document.addEventListener("astro:page-load", mountPractice);
mountPractice();

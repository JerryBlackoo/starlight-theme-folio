import { test, expect, capture, choosePalette, palette } from "./helpers";

test("F023 actual answer card counts, source summary and question navigation", async ({
  page,
}, info) => {
  await page.goto("/fixtures/question-summary/");
  await choosePalette(page, palette(info));
  await expect(page.locator("[data-folio-summary-shell]")).toHaveAttribute(
    "data-folio-summary-bound",
    "true"
  );
  const progress = page.locator("[data-folio-answer-progress]");
  const bar = page.locator("[data-folio-answer-progress-bar]");
  const summary = (id: string) =>
    page.locator('[data-folio-summary-for="fixture-study-' + id + '"]');
  const form = (id: string) => page.locator('[data-folio-grading-card="fixture-study-' + id + '"]');
  await expect(progress).toHaveText("0 of 7 source responses checked or revealed");
  await expect(bar).toHaveAttribute("value", "0");
  await expect(summary("even").locator("[data-folio-summary-source]")).toHaveText("");
  await expect(summary("even").locator("[data-folio-summary-details]")).toBeHidden();

  await summary("even").getByRole("link", { name: "1. Single choice" }).click();
  await expect(page).toHaveURL(/#folio-answer-question-fixture-study-even$/);
  await expect(form("even")).toBeInViewport();
  await expect(form("even")).toHaveAttribute("data-folio-grading-bound", "true");
  await form("even").getByLabel("B. 4", { exact: true }).check();
  await form("even").getByRole("button", { name: "Check source answer" }).click();
  await expect(progress).toHaveText("1 of 7 source responses checked or revealed");
  await expect(summary("even").locator("[data-folio-summary-status]")).toHaveText("Matches source");
  await expect(summary("even").locator("[data-folio-summary-attempt]")).toHaveText("B");
  await expect(summary("even").locator("[data-folio-summary-source]")).toHaveText("B");
  await form("even").getByRole("link", { name: "Back to answer card" }).click();
  await expect(page).toHaveURL(/#folio-answer-card$/);
  await expect(summary("even")).toBeInViewport();

  await summary("primes").getByRole("link", { name: "2. Multiple choice" }).click();
  await expect(page).toHaveURL(/#folio-answer-question-fixture-study-primes$/);
  await expect(form("primes")).toBeInViewport();
  await form("primes").getByLabel("A. 2", { exact: true }).check();
  await form("primes").getByRole("button", { name: "Check source answer" }).click();
  await expect(progress).toHaveText("2 of 7 source responses checked or revealed");
  await expect(summary("primes").locator("[data-folio-summary-status]")).toHaveText(
    "Differs from source"
  );
  await expect(summary("primes").locator("[data-folio-summary-attempt]")).toHaveText("A");
  await expect(summary("primes").locator("[data-folio-summary-source]")).toHaveText("A, C");
  await form("primes").getByRole("link", { name: "Back to answer card" }).click();

  await summary("sum").getByRole("link", { name: "4. Fill in the blank" }).click();
  await form("sum").getByLabel("Your response").fill("6+6");
  await form("sum").getByRole("button", { name: "Check source answer" }).click();
  await form("sum").getByRole("button", { name: "Needs review" }).click();
  await expect(progress).toHaveText("3 of 7 source responses checked or revealed");
  await expect(bar).toHaveAttribute("value", "3");
  await expect(summary("sum").locator("[data-folio-summary-self]")).toHaveText(
    "Self-assessment: needs review."
  );
  await expect(summary("sum").locator("[data-folio-summary-source]")).toHaveText("12");
  await expect(summary("stack").locator("[data-folio-summary-source]")).toHaveText("");
  await form("sum").getByRole("link", { name: "Back to answer card" }).click();
  await expect(page).toHaveURL(/#folio-answer-card$/);
  await expect(progress).toBeInViewport();
  await capture(page, info, "F023.answer-card", "checked-summary", { fullPage: false });

  await summary("even").getByRole("link", { name: "1. Single choice" }).click();
  await form("even").getByRole("button", { name: "Try again" }).click();
  await expect(progress).toHaveText("2 of 7 source responses checked or revealed");
  await expect(summary("even").locator("[data-folio-summary-status]")).toHaveText("Not checked");
  await expect(summary("even").locator("[data-folio-summary-source]")).toHaveText("");
  await form("sum").getByLabel("Your response").fill("12");
  await expect(progress).toHaveText("1 of 7 source responses checked or revealed");
  await expect(summary("sum").locator("[data-folio-summary-details]")).toBeHidden();
  await page.reload();
  await expect(progress).toHaveText("0 of 7 source responses checked or revealed");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

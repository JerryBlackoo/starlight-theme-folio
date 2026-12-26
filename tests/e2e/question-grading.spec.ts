import { test, expect, capture, choosePalette, palette } from "./helpers";

test("F020 submission compares single, multiple and boolean source values", async ({
  page,
}, info) => {
  await page.goto("/fixtures/question-grading/");
  await choosePalette(page, palette(info));
  await expect(
    page.getByRole("heading", { level: 1, name: "Source answer practice samples" })
  ).toBeVisible();
  const single = page.locator('[data-folio-grading-card="fixture-study-even"]');
  const multi = page.locator('[data-folio-grading-card="fixture-study-primes"]');
  const boolean = page.locator('[data-folio-grading-card="fixture-study-stack"]');
  const result = (card: typeof single) => card.locator("[data-folio-grading-verdict]");
  const answer = (card: typeof single) => card.locator("[data-folio-source-answer]");
  await expect(single.locator("[data-folio-grading-response]")).toBeHidden();
  await single.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(single)).toHaveAttribute("data-comparison", "incomplete");
  await expect(answer(single)).toHaveText("");
  await single.getByLabel("A. 3", { exact: true }).check();
  await single.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(single)).toHaveAttribute("data-comparison", "different");
  await expect(answer(single)).toHaveText("B");
  await single.getByLabel("B. 4", { exact: true }).check();
  await expect(single.locator("[data-folio-grading-response]")).toBeHidden();
  await single.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(single)).toHaveAttribute("data-comparison", "match");
  await expect(answer(single)).toBeVisible();
  await expect(answer(single)).toHaveText("B");

  await multi.getByLabel("C. 5", { exact: true }).check();
  await multi.getByLabel("A. 2", { exact: true }).check();
  await multi.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(multi)).toHaveAttribute("data-comparison", "match");
  await expect(answer(multi)).toHaveText("A, C");
  await multi.getByLabel("B. 4", { exact: true }).check();
  await multi.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(multi)).toHaveAttribute("data-comparison", "different");
  await result(multi).scrollIntoViewIfNeeded();
  await capture(page, info, "F020.source-comparison", "choice-checked", { fullPage: false });

  await boolean.getByLabel("False", { exact: true }).check();
  await boolean.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(boolean)).toHaveAttribute("data-comparison", "different");
  await boolean.getByLabel("True", { exact: true }).check();
  await boolean.getByRole("button", { name: "Check source answer" }).click();
  await expect(result(boolean)).toHaveAttribute("data-comparison", "match");
  await expect(answer(boolean)).toHaveText("True");
  await boolean.getByRole("button", { name: "Try again" }).click();
  await expect(boolean.locator("[data-folio-grading-response]")).toBeHidden();
  await expect(boolean.getByLabel("True", { exact: true })).not.toBeChecked();
});

test("F021 fill exact value, nonliteral expression and self-assessment", async ({ page }, info) => {
  await page.goto("/fixtures/question-grading/");
  await choosePalette(page, palette(info));
  const fill = page.locator('[data-folio-grading-card="fixture-study-sum"]');
  const response = fill.getByLabel("Your response");
  const verdict = fill.locator("[data-folio-grading-verdict]");
  await expect(fill.locator("[data-folio-grading-response]")).toBeHidden();
  await response.fill(" 12 ");
  await fill.getByRole("button", { name: "Check source answer" }).click();
  await expect(verdict).toHaveAttribute("data-comparison", "match");
  await expect(fill.locator("[data-folio-source-answer]")).toHaveText("12");
  await expect(fill.getByText("No source explanation supplied.")).toBeVisible();
  await response.fill("6+6");
  await expect(fill.locator("[data-folio-grading-response]")).toBeHidden();
  await fill.getByRole("button", { name: "Check source answer" }).click();
  await expect(verdict).toHaveAttribute("data-comparison", "self-review");
  await fill.getByRole("button", { name: "Understood" }).click();
  await expect(fill.locator("[data-folio-self-result]")).toHaveText("Self-assessment: understood.");
  await fill.getByRole("button", { name: "Needs review" }).click();
  await expect(fill.locator("[data-folio-self-result]")).toHaveText(
    "Self-assessment: needs review."
  );
  await fill.locator("[data-folio-grading-response]").scrollIntoViewIfNeeded();
  await capture(page, info, "F021.fill", "self-review", { fullPage: false });
});

test("F022 source-only subjective, proof and programming self-assessment", async ({
  page,
}, info) => {
  await page.goto("/fixtures/question-grading/");
  await choosePalette(page, palette(info));
  for (const [slug, text] of [
    ["citation", "A citation points back to the original."],
    ["even-proof", "Use even integer factors."],
    ["larger", "throw new Error('never executed')"],
  ] as const) {
    const card = page.locator('[data-folio-grading-card="fixture-study-' + slug + '"]');
    await expect(card.locator("[data-folio-grading-response]")).toBeHidden();
    await card.getByLabel("Your response").fill(text);
    await card.getByRole("button", { name: "Reveal source response" }).click();
    await expect(card.locator("[data-folio-grading-verdict]")).toHaveAttribute(
      "data-comparison",
      "self-review"
    );
    await expect(card.locator("[data-folio-source-answer]")).not.toHaveText("");
    if (slug === "even-proof") {
      await expect(card.getByText("No source explanation supplied.")).toBeVisible();
    } else {
      await expect(card.locator("[data-folio-source-analysis]")).not.toHaveText("");
    }
    await card.getByRole("button", { name: "Understood" }).click();
    await expect(card.locator("[data-folio-self-result]")).toHaveText(
      "Self-assessment: understood."
    );
    if (slug === "larger") {
      await card.locator("[data-folio-grading-response]").scrollIntoViewIfNeeded();
      await capture(page, info, "F022.self-assessment", "programming-text", { fullPage: false });
    }
    await card.getByRole("button", { name: "Try again" }).click();
    await expect(card.getByLabel("Your response")).toHaveValue("");
    await expect(card.locator("[data-folio-grading-response]")).toBeHidden();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

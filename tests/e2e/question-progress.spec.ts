import { test, expect, capture, choosePalette, palette } from "./helpers";

const before = process.env.FOLIO_PROGRESS_STAGE === "before";
const path = "/fixtures/question-grading/";

test("@F023 the answer overview follows checks, review and reset", async ({ page }, testInfo) => {
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  await choosePalette(page, palette(testInfo));
  const overview = page.locator("[data-folio-grading-summary]");
  if (before) {
    await expect(overview).toHaveCount(0);
    await expect(page.locator("[data-folio-grading-card]")).toHaveCount(7);
    await capture(page, testInfo, "F023.progress", "before", { fullPage: false });
    return;
  }

  const status = overview.getByRole("status");
  const progress = overview.getByRole("progressbar", { name: "Checked responses" });
  const first = overview.locator('[data-folio-summary-question="fixture-study-even"]');
  const review = overview.locator('[data-folio-summary-question="fixture-study-citation"]');
  const answer = first.locator("[data-folio-summary-answer]");
  await expect(status).toHaveText("0 of 7 checked");
  await expect(progress).toHaveAttribute("value", "0");
  await expect(answer).toBeEmpty();
  await overview.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F023.progress", "empty", { fullPage: false });

  await first.getByRole("link", { name: "Question 1", exact: true }).click();
  await expect(page).toHaveURL(/#fixture-study-even$/u);
  const choice = page.locator("#fixture-study-even");
  await expect(choice).toBeInViewport();
  await choice.getByRole("radio", { name: "A. 3", exact: true }).check();
  await choice.getByRole("button", { name: "Check source answer" }).click();
  await expect(first.locator("[data-folio-summary-state]")).toHaveText("Differs from source");
  await expect(answer).toHaveText("B");
  await expect(progress).toHaveAttribute("value", "1");

  await review.getByRole("link", { name: "Question 5", exact: true }).click();
  await expect(page).toHaveURL(/#fixture-study-citation$/u);
  const written = page.locator("#fixture-study-citation");
  await written.getByLabel("Your response").fill("A reader can look up the source.");
  await written.getByRole("button", { name: "Reveal source response" }).click();
  await expect(review.locator("[data-folio-summary-state]")).toHaveText("Needs review");
  await expect(status).toHaveText(
    "2 of 7 checked. 0 match, 1 differ, 1 need review, 0 self-assessed."
  );
  await written.getByRole("button", { name: "Needs review", exact: true }).click();
  await expect(review.locator("[data-folio-summary-state]")).toHaveText("Needs review");
  await written.getByRole("button", { name: "Understood", exact: true }).click();
  await expect(review.locator("[data-folio-summary-state]")).toHaveText("Self-assessed");
  await expect(status).toHaveText(
    "2 of 7 checked. 0 match, 1 differ, 0 need review, 1 self-assessed."
  );
  await overview.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F023.progress", "reviewed", { fullPage: false });

  await choice.getByRole("button", { name: "Try again" }).click();
  await expect(first.locator("[data-folio-summary-state]")).toHaveText("Not checked");
  await expect(answer).toBeEmpty();
  await expect(status).toHaveText(
    "1 of 7 checked. 0 match, 0 differ, 0 need review, 1 self-assessed."
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(status).toHaveText("0 of 7 checked");
  await expect(progress).toHaveAttribute("value", "0");
});

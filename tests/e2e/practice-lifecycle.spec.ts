import { test, expect, capture, choosePalette, palette } from "./helpers";

const route = "/fixtures/practice/even/";
const before = process.env.FOLIO_PRACTICE_STAGE === "before";

test("@F019 submit and redo a response across real practice pages", async ({ page }, testInfo) => {
  await page.goto("/fixtures/reading/");
  await choosePalette(page, palette(testInfo));
  const response = await page.goto(route);
  if (before) {
    expect(response?.status()).toBe(404);
    await expect(page.locator("[data-folio-practice]")).toHaveCount(0);
    await capture(page, testInfo, "F019.practice", "before", { fullPage: false });
    return;
  }

  expect(response?.status()).toBe(200);
  const exercise = page.locator("[data-folio-practice]");
  const submit = exercise.getByRole("button", { name: "Submit response" });
  const redo = exercise.getByRole("button", { name: "Redo" });
  const answer = exercise.locator("[data-folio-source-answer]");
  const choice = exercise.getByRole("radio", { name: "B. 4", exact: true });
  await expect(exercise).toHaveAttribute("data-folio-attempt-state", "idle");
  await expect(submit).toBeDisabled();
  await expect(answer).toBeEmpty();
  await choice.check();
  await expect(exercise).toHaveAttribute("data-folio-attempt-state", "answering");
  await exercise.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F019.practice", "answering", { fullPage: false });
  await submit.click();
  await expect(exercise.getByRole("status")).toHaveText("Response submitted");
  await expect(answer).toHaveText("B");
  await expect(choice).toBeDisabled();
  await expect(submit).toBeDisabled();
  await capture(page, testInfo, "F019.practice", "submitted", { fullPage: false });

  await redo.click();
  await expect(exercise).toHaveAttribute("data-folio-attempt-state", "idle");
  await expect(choice).not.toBeChecked();
  await expect(choice).toBeEnabled();
  await expect(answer).toBeEmpty();
  await exercise.getByRole("link", { name: "Try a written response" }).click();
  await expect(page).toHaveURL(/\/fixtures\/practice\/citation\/$/u);
  const written = exercise.getByRole("textbox", { name: "Your response" });
  await expect(written).toHaveValue("");
  await expect(submit).toBeDisabled();
  await written.fill("  ");
  await expect(submit).toBeDisabled();
  await written.fill("To find the original work.");
  await submit.click();
  await expect(answer).toHaveText("It lets the reader find the original material.");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(exercise).toHaveAttribute("data-folio-attempt-state", "idle");
  await expect(written).toHaveValue("");
  await expect(answer).toBeEmpty();
  await exercise.getByRole("link", { name: "Try a choice" }).click();
  await expect(page).toHaveURL(/\/fixtures\/practice\/even\/$/u);
  await expect(choice).not.toBeChecked();
  await expect(submit).toBeDisabled();
});

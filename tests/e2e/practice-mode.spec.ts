// The focused workflow copies this source beside the fixed F041 browser helpers.
import { test, expect, capture, choosePalette } from "./helpers";

test("F018/F019 reading modes, practice submit, retry and clean navigation", async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  await page.goto("/fixtures/reading/");
  await choosePalette(page, "gray");

  // The existing Folio reading controls are still all available. Practice
  // uses a separate route rather than corrupting the stored AnswerMode.
  const prefs = page.locator("[data-folio-prefs-toggle]");
  await prefs.click();
  const modes = page.locator('[data-pref-group="answers"] [role="radio"]');
  await expect(modes).toHaveCount(4);
  for (const mode of ["expanded", "end", "hidden", "collapsed"]) {
    const radio = page.locator(`[data-pref="answers"][data-value="${mode}"]`);
    await radio.click();
    await expect(radio).toHaveAttribute("aria-checked", "true");
  }
  await prefs.click();
  await expect(page.locator("[data-folio-prefs-menu]")).toBeHidden();

  const enter = page
    .locator('[data-folio-study-mode="reading"]')
    .getByRole("link", { name: "Practice mode", exact: true });
  await expect(enter).toBeVisible();
  await enter.click();
  await expect(page).toHaveURL(/\/fixtures\/practice\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Practice mode" })).toBeVisible();
  const progress = page.locator("[data-folio-practice-progress]");
  const first = page.locator('[data-folio-practice-question="fixture-study-sum"]');
  const second = page.locator('[data-folio-practice-question="fixture-study-citation"]');
  await expect(page.locator("[data-folio-practice-question]")).toHaveCount(2);
  await expect(progress).toHaveText("0 / 2 submitted");
  await expect(first.locator("[data-folio-practice-answer]")).toBeHidden();
  await expect(first.locator("[data-folio-practice-answer-text]")).toHaveText("");
  await expect(first.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await capture(page, info, "F018.practice", "before-answer", { fullPage: false });

  const response = first.getByRole("textbox", { name: "Your response" });
  await response.fill("12");
  await expect(first).toHaveAttribute("data-phase", "answering");
  await expect(first.getByRole("button", { name: "Submit", exact: true })).toBeEnabled();
  await expect(progress).toHaveText("0 / 2 submitted");
  await first.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(first).toHaveAttribute("data-phase", "submitted");
  await expect(first.locator("[data-folio-practice-answer-text]")).toHaveText("12");
  await expect(first.locator("[data-folio-practice-answer]")).toBeVisible();
  await expect(first.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await expect(progress).toHaveText("1 / 2 submitted");
  await capture(page, info, "F019.practice", "submitted-source-answer", { fullPage: false });

  await first.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(first).toHaveAttribute("data-phase", "idle");
  await expect(response).toHaveValue("");
  await expect(response).toBeFocused();
  await expect(first.locator("[data-folio-practice-answer]")).toBeHidden();
  await expect(first.locator("[data-folio-practice-answer-text]")).toHaveText("");
  await expect(progress).toHaveText("0 / 2 submitted");

  await second
    .getByRole("textbox", { name: "Your response" })
    .fill("A reader can find the original.");
  await second.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(second.locator("[data-folio-practice-answer-text]")).toHaveText(
    "It lets the reader find the original material."
  );
  await expect(second.locator("[data-folio-practice-analysis-text]")).toHaveText(
    "Other self-evaluated reasons may be valid."
  );
  await expect(progress).toHaveText("1 / 2 submitted");
  await expect(first.locator("[data-folio-practice-answer]")).toBeHidden();
  await page.getByRole("button", { name: "Reset session", exact: true }).click();
  await expect(second.getByRole("textbox", { name: "Your response" })).toHaveValue("");
  await expect(progress).toHaveText("0 / 2 submitted");
  await capture(page, info, "F019.practice", "retry-and-reset", { fullPage: false });

  await response.fill("an ephemeral answer");
  await page.reload();
  await expect(response).toHaveValue("");
  await expect(first.locator("[data-folio-practice-answer]")).toBeHidden();
  await expect(progress).toHaveText("0 / 2 submitted");

  await page.getByRole("link", { name: "Exit practice", exact: true }).click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/$/);
  await expect(page.locator("details[data-answer]")).not.toHaveAttribute("open", /.*/);
  await prefs.click();
  await expect(page.locator('[data-pref="answers"][data-value="collapsed"]')).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await prefs.click();
  await enter.click();
  await expect(progress).toHaveText("0 / 2 submitted");
  await expect(response).toHaveValue("");
  await expect(page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

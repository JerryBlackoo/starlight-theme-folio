import { chromium, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const origin = "http://127.0.0.1:4175";
const storage = readFileSync(new URL("./storage.js", import.meta.url), "utf8");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await context.newPage();
await page.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) await route.abort();
  else if (url.pathname === "/fixtures/wrongbook-seed/") {
    await route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Original wrongbook setup</title>",
    });
  } else if (url.pathname === "/__synthetic-storage.js") {
    await route.fulfill({ contentType: "text/javascript", body: storage });
  } else await route.continue();
});
try {
  await page.goto(origin + "/mistakes/");
  const book = page.locator("[data-folio-wrongbook]");
  const status = book.getByRole("status");
  await expect(status).toHaveText("No local mistake records yet.");
  await page.goto(origin + "/fixtures/wrongbook-seed/");
  await page.evaluate(async () => {
    const { openLearningStorage } = await import("/__synthetic-storage.js");
    const store = await openLearningStorage();
    const base = {
      contentRevision: "fixture-review-v1",
      response: "synthetic value",
      result: "incorrect",
      submittedAt: 100,
    };
    await store.saveAttempt({
      ...base,
      attemptId: "synthetic-wrongbook-a1",
      questionId: "synthetic-wrongbook-sum",
      occurrenceId: "synthetic-wrongbook-sum-occ1",
    });
    await store.saveAttempt({
      ...base,
      attemptId: "synthetic-wrongbook-a2",
      questionId: "synthetic-wrongbook-difference",
      occurrenceId: "synthetic-wrongbook-difference-occ1",
    });
    await store.saveAttempt({
      ...base,
      attemptId: "synthetic-wrongbook-a3",
      questionId: "synthetic-wrongbook-difference",
      occurrenceId: "synthetic-wrongbook-difference-occ1",
      result: "correct",
      submittedAt: 200,
    });
    await store.saveAttempt({
      ...base,
      attemptId: "synthetic-wrongbook-a4",
      questionId: "synthetic-wrongbook-unknown",
      occurrenceId: "unknown-fixture-occurrence",
    });
    store.close();
  });
  await page.goto(origin + "/mistakes/");
  await expect(status).toHaveText("Showing 3 of 3 matching records.");
  await expect(book.locator("[data-wrongbook-total]")).toHaveText("3");
  await expect(book.locator("[data-wrongbook-open]")).toHaveText("2");
  await expect(book.locator("[data-wrongbook-resolved]")).toHaveText("1");
  await expect(book.getByText("Source location unavailable for this occurrence.")).toHaveCount(1);
  if (process.env.FOLIO_WRONGBOOK_SCREENSHOT)
    await page.screenshot({ path: process.env.FOLIO_WRONGBOOK_SCREENSHOT });
  await book.getByRole("button", { name: "Open", exact: true }).click();
  await expect(status).toHaveText("Showing 2 of 2 matching records.");
  await book.getByLabel("Search question ID or known source").fill("sum");
  await expect(status).toHaveText("Showing 1 of 1 matching records.");
  const link = book.getByRole("link", { name: "Open source question" });
  await expect(link).toHaveAttribute("href", "/fixtures/wrongbook-source/#sum");
  await link.click();
  await expect(page).toHaveURL(/\/fixtures\/wrongbook-source\/#sum$/);
  await expect(page.locator("#sum")).toHaveText("Add 2 and 3.");
  await page.getByRole("link", { name: "Back to mistakes" }).click();
  await expect(status).toHaveText("Showing 3 of 3 matching records.");
  await book.getByRole("button", { name: "Resolved", exact: true }).click();
  await expect(status).toHaveText("Showing 1 of 1 matching records.");
  await expect(book.getByRole("link", { name: "Open source question" })).toHaveAttribute(
    "href",
    "/fixtures/wrongbook-source/#difference"
  );
  process.stdout.write(
    "PASS: actual Starlight wrongbook empty state, three persisted records, open/resolved and search filters, exact source anchor and unknown-location omission\n"
  );
} finally {
  await context.close();
  await browser.close();
}

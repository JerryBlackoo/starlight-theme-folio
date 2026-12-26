import { readFileSync } from "node:fs";
import path from "node:path";
import { test, expect, capture, choosePalette, palette } from "./helpers";

test("F027 a real stored wrongbook queue retries exact original sources and resolves only matched records", async ({
  page,
}, info) => {
  // Explicit local test seeding through the exact existing storage adapter,
  // not app auto-seeding and not user data. These two local files are built
  // from the pinned source for this isolated browser context only.
  const report = process.env.FOLIO_REVIEW_REPORT;
  if (!report) throw new Error("Need the exact fixture seed compilation");
  for (const file of ["storage.js", "wrongbook-fixture.js"]) {
    const bytes = readFileSync(path.join(report, "seed", file));
    await page.route("**/review-seed/" + file, route =>
      route.fulfill({ contentType: "text/javascript", body: bytes })
    );
  }

  await page.goto("/mistakes/");
  await page.evaluate(async () => {
    const storage = await import("/review-seed/storage.js");
    const fixture = await import("/review-seed/wrongbook-fixture.js");
    const db = await storage.openLearningStorage();
    try {
      const sources = fixture.wrongbookFixtureSources;
      const start = Date.now() - 10000;
      for (const [index, source] of sources.entries()) {
        await db.saveAttempt({
          attemptId: "review-fixture-seed-" + index,
          questionId: source.questionId,
          contentRevision: source.contentRevision,
          occurrenceId: source.occurrenceId,
          response: "0",
          result: "incorrect",
          submittedAt: start + index,
        });
      }
      const first = sources[0];
      await db.saveAttempt({
        attemptId: "review-fixture-held-old-revision",
        questionId: first.questionId,
        contentRevision: "unknown-old-revision",
        occurrenceId: first.occurrenceId,
        response: "0",
        result: "incorrect",
        submittedAt: start + sources.length,
      });
    } finally {
      db.close();
    }
  });
  await page.reload();
  await expect(page.locator("[data-wrongbook-open]")).toHaveText("3");
  await choosePalette(page, palette(info));
  await page.getByRole("link", { name: "Start review queue", exact: true }).click();
  await expect(page).toHaveURL(/\/fixtures\/review-queue\/$/);
  const root = page.locator("[data-folio-review-queue]");
  const count = root.locator("[data-folio-review-count]");
  const prompt = root.locator("[data-folio-review-prompt]");
  const form = root.locator("[data-folio-review-form]");
  const status = root.locator("[data-folio-review-status]");
  const retry = form.getByLabel("Retry response (plain text)");
  const submit = form.getByRole("button", { name: "Submit retry" });
  await expect(count).toHaveText(
    "Open mistakes: 3; ready to retry: 2; source unavailable or held: 1."
  );
  await expect(form).toHaveAttribute("data-folio-review-question", "synthetic-wrongbook-sum");
  await expect(prompt).toContainText("2");
  await expect(form.getByRole("link", { name: "Open original fixture source" })).toHaveAttribute(
    "href",
    "/fixtures/wrongbook-source/#sum"
  );
  await retry.fill("6");
  await submit.click();
  await expect(status).toContainText("the mistake remains open");
  await expect(count).toHaveText(
    "Open mistakes: 3; ready to retry: 2; source unavailable or held: 1."
  );
  await expect(form).toHaveAttribute(
    "data-folio-review-question",
    "synthetic-wrongbook-difference"
  );

  await root.getByRole("button", { name: "Next open item" }).click();
  await expect(form).toHaveAttribute("data-folio-review-question", "synthetic-wrongbook-sum");
  await retry.fill("2+3");
  await submit.click();
  await expect(status).toContainText("Nonliteral response saved without grading");
  await expect(count).toHaveText(
    "Open mistakes: 3; ready to retry: 2; source unavailable or held: 1."
  );
  await expect(form).toHaveAttribute(
    "data-folio-review-question",
    "synthetic-wrongbook-difference"
  );
  await capture(page, info, "F027.wrong-review", "retry-queued", { fullPage: false });

  await retry.fill("7");
  await submit.click();
  await expect(status).toContainText("this mistake is resolved");
  await expect(count).toHaveText(
    "Open mistakes: 2; ready to retry: 1; source unavailable or held: 1."
  );
  await expect(form).toHaveAttribute("data-folio-review-question", "synthetic-wrongbook-sum");
  await retry.fill("5");
  await submit.click();
  await expect(count).toHaveText(
    "Open mistakes: 1; ready to retry: 0; source unavailable or held: 1."
  );
  await expect(form).toBeHidden();

  // Verify actual reopened browser-local persistence and no stale-source resolution.
  await page.reload();
  await expect(count).toHaveText(
    "Open mistakes: 1; ready to retry: 0; source unavailable or held: 1."
  );
  const readback = await page.evaluate(async () => {
    const storage = await import("/review-seed/storage.js");
    const fixture = await import("/review-seed/wrongbook-fixture.js");
    const db = await storage.openLearningStorage();
    try {
      const records = [];
      for (const source of fixture.wrongbookFixtureSources) {
        const row = await db.getMistake(source.questionId, source.contentRevision);
        const latest = await db.getAttempt(row.latestAttemptId);
        records.push({
          state: row.state,
          result: latest.result,
          response: latest.response,
          occurrence: latest.occurrenceId,
        });
      }
      const held = await db.getMistake(
        fixture.wrongbookFixtureSources[0].questionId,
        "unknown-old-revision"
      );
      const attempts = await db.listAttempts();
      return {
        records,
        heldState: held.state,
        count: attempts.length,
        ungraded: attempts.filter(a => a.result === "ungraded").length,
      };
    } finally {
      db.close();
    }
  });
  expect(readback.records).toEqual([
    {
      state: "resolved",
      result: "correct",
      response: "5",
      occurrence: "synthetic-wrongbook-sum-occ1",
    },
    {
      state: "resolved",
      result: "correct",
      response: "7",
      occurrence: "synthetic-wrongbook-difference-occ1",
    },
  ]);
  expect(readback.heldState).toBe("open");
  expect(readback.count).toBe(7);
  expect(readback.ungraded).toBe(1);
  await root.getByRole("link", { name: "Back to wrongbook" }).click();
  await expect(page).toHaveURL(/\/mistakes\/$/);
  await expect(page.locator("[data-wrongbook-open]")).toHaveText("1");
  await expect(page.locator("[data-wrongbook-resolved]")).toHaveText("2");
});

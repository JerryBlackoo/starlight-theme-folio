// Source-neutral real Chromium IndexedDB smoke. Workflow places compiled
// storage.js and this test together in the pinned browser harness.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./storage.js", import.meta.url), "utf8");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const origin = "http://127.0.0.1:43825";
await page.route("**/*", async route => {
  const url = new URL(route.request().url());
  // This private browser context has exactly two self-authored local fixture
  // resources; any other request is aborted, no network or source assets.
  if (url.origin !== origin) {
    await route.abort();
  } else if (url.pathname === "/storage.js") {
    await route.fulfill({ contentType: "text/javascript", body: source });
  } else if (url.pathname === "/") {
    await route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Synthetic learning records smoke</title><p>Local fixture</p>",
    });
  } else {
    await route.abort();
  }
});
try {
  await page.goto(origin + "/");
  const first = await page.evaluate(async () => {
    const mod = await import("/storage.js");
    const store = await mod.openLearningStorage();
    const record = {
      attemptId: "synthetic-attempt-1",
      questionId: "synthetic-question",
      contentRevision: "rev-1",
      occurrenceId: "synthetic-occurrence",
      response: ["synthetic-choice"],
      result: "incorrect",
      submittedAt: 100,
    };
    const inserted = await store.saveAttempt(record);
    const repeated = await store.saveAttempt(record);
    let conflictRejected = false;
    try {
      await store.saveAttempt({ ...record, response: "different" });
    } catch {
      conflictRejected = true;
    }
    const attempts = await store.listAttempts(record.questionId, record.contentRevision);
    const mistake = await store.getMistake(record.questionId, record.contentRevision);
    store.close();
    return { inserted, repeated, conflictRejected, attempts, mistake };
  });
  assert.equal(first.inserted, "inserted");
  assert.equal(first.repeated, "existing");
  assert.equal(first.conflictRejected, true);
  assert.equal(first.attempts.length, 1);
  assert.equal(first.mistake.state, "open");
  await page.reload();
  const replay = await page.evaluate(async () => {
    const mod = await import("/storage.js");
    const store = await mod.openLearningStorage();
    const prior = await store.getAttempt("synthetic-attempt-1");
    const wrong = await store.getMistake(prior.questionId, prior.contentRevision);
    await store.saveAttempt({
      ...prior,
      attemptId: "synthetic-attempt-2",
      result: "correct",
      submittedAt: 200,
    });
    await store.saveAttempt({
      ...prior,
      attemptId: "synthetic-attempt-old",
      result: "incorrect",
      submittedAt: 150,
    });
    await store.saveAttempt({
      ...prior,
      attemptId: "synthetic-attempt-revision-2",
      contentRevision: "rev-2",
      result: "incorrect",
      submittedAt: 300,
    });
    await store.saveAttempt({
      ...prior,
      attemptId: "synthetic-ungraded",
      questionId: "ungraded-fixture",
      result: "ungraded",
      submittedAt: 400,
    });
    const mistakes = await store.listMistakes();
    const attempts = await store.listAttempts();
    store.close();
    return { prior, wrong, mistakes, attempts: attempts.length };
  });
  assert.equal(replay.prior.attemptId, "synthetic-attempt-1");
  assert.equal(replay.wrong.state, "open");
  assert.equal(replay.attempts, 5);
  assert.equal(replay.mistakes.length, 2);
  assert.equal(replay.mistakes.find(x => x.contentRevision === "rev-1").state, "resolved");
  assert.equal(
    replay.mistakes.find(x => x.contentRevision === "rev-1").latestAttemptId,
    "synthetic-attempt-2"
  );
  assert.equal(replay.mistakes.find(x => x.contentRevision === "rev-2").state, "open");
  process.stdout.write(
    "PASS: real Chromium IndexedDB save, duplicate id, conflict rejection, reload, revision scope and mistake state\n"
  );
} finally {
  await context.close();
  await browser.close();
}

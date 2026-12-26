import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "http://127.0.0.1:4176";
const browser = await chromium.launch({ headless: true });
const contexts = [];
const attempt = {
  attemptId: "backup-attempt",
  questionId: "backup-question",
  contentRevision: "fixture-rev1",
  occurrenceId: "backup-occurrence",
  response: ["original-choice"],
  result: "incorrect",
  submittedAt: 100,
};
const mistake = {
  questionId: attempt.questionId,
  contentRevision: attempt.contentRevision,
  state: "open",
  latestAttemptId: attempt.attemptId,
  updatedAt: 100,
};
const note = {
  questionId: attempt.questionId,
  contentRevision: attempt.contentRevision,
  occurrenceId: attempt.occurrenceId,
  text: "Synthetic literal note <b>not HTML</b>",
  favorite: true,
  marked: false,
  updatedAt: 200,
};
const expected = { schemaVersion: 1, attempts: [attempt], mistakes: [mistake], notes: [note] };

async function createPage() {
  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1200, height: 900 },
  });
  contexts.push(context);
  const page = await context.newPage();
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin !== origin) return route.abort();
    return route.continue();
  });
  await page.goto(origin + "/fixtures/learning-backup/");
  return page;
}
const controls = page => {
  const panel = page.locator("[data-folio-learning-backup]");
  return {
    panel,
    status: panel.getByRole("status"),
    input: panel.getByLabel("Choose backup JSON"),
    restore: panel.getByRole("button", { name: "Restore missing records" }),
    exportButton: panel.getByRole("button", { name: "Export local JSON backup" }),
  };
};
async function readRecords(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("folio-learning-records", 2);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(["attempts", "mistakes", "question-notes"], "readonly");
          const a = tx.objectStore("attempts").getAll();
          const m = tx.objectStore("mistakes").getAll();
          const n = tx.objectStore("question-notes").getAll();
          tx.oncomplete = () => {
            db.close();
            resolve({ schemaVersion: 1, attempts: a.result, mistakes: m.result, notes: n.result });
          };
          tx.onabort = () => reject(tx.error);
        };
      })
  );
}
async function choose(page, payload) {
  await controls(page).input.setInputFiles({
    name: "original-fixture-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(payload)),
  });
}

try {
  const source = await createPage();
  // Test fixture setup, not application behavior: insert only self-authored data
  // into a fresh isolated origin using the exact declared IndexedDB schema.
  await source.evaluate(
    backup =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("folio-learning-records", 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          const a = db.createObjectStore("attempts", { keyPath: "attemptId" });
          a.createIndex("question-revision", ["questionId", "contentRevision"]);
          db.createObjectStore("mistakes", { keyPath: ["questionId", "contentRevision"] });
          db.createObjectStore("question-notes", { keyPath: ["questionId", "contentRevision"] });
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(["attempts", "mistakes", "question-notes"], "readwrite");
          tx.objectStore("attempts").add(backup.attempts[0]);
          tx.objectStore("mistakes").add(backup.mistakes[0]);
          tx.objectStore("question-notes").add(backup.notes[0]);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    expected
  );
  const [download] = await Promise.all([
    source.waitForEvent("download"),
    controls(source).exportButton.click(),
  ]);
  await expect(controls(source).status).toContainText("Exported 3 records locally");
  const exported = JSON.parse(readFileSync(await download.path(), "utf8"));
  assert.deepEqual(exported, expected);

  const target = await createPage();
  await choose(target, { ...exported, schemaVersion: 999 });
  await expect(controls(target).status).toHaveText("Backup rejected. No records were changed.");
  await expect(controls(target).restore).toBeDisabled();
  await choose(target, exported);
  await expect(controls(target).status).toContainText("Preview: 3 new, 0 matching, 0 conflicting");
  await expect(controls(target).restore).toBeEnabled();
  if (process.env.FOLIO_BACKUP_SCREENSHOT)
    await target.screenshot({ path: process.env.FOLIO_BACKUP_SCREENSHOT });
  await controls(target).restore.click();
  await expect(controls(target).status).toContainText("Restored 3 records");
  assert.deepEqual(await readRecords(target), expected);
  await target.reload();
  assert.deepEqual(await readRecords(target), expected);

  await choose(target, exported);
  await expect(controls(target).status).toContainText("Preview: 0 new, 3 matching, 0 conflicting");
  await controls(target).restore.click();
  await expect(controls(target).status).toContainText("Restored 0 records");
  assert.deepEqual(await readRecords(target), expected);

  const newNote = { ...note, questionId: "backup-new-note" };
  await choose(target, {
    ...exported,
    notes: [{ ...note, text: "Conflicting original" }, newNote],
  });
  await expect(controls(target).status).toContainText("Preview: 1 new, 2 matching, 1 conflicting");
  await expect(controls(target).restore).toBeDisabled();
  assert.deepEqual(await readRecords(target), expected);
  // Recheck an actual conflict that appears after a previously valid preview.
  await choose(target, { ...exported, notes: [note, newNote] });
  await expect(controls(target).status).toContainText("Preview: 1 new, 3 matching, 0 conflicting");
  const concurrentlyChanged = { ...note, text: "Separate locally saved change" };
  await target.evaluate(
    value =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("folio-learning-records", 2);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("question-notes", "readwrite");
          tx.objectStore("question-notes").put(value);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    concurrentlyChanged
  );
  await controls(target).restore.click();
  await expect(controls(target).status).toHaveText(
    "Restore failed or conflicts changed. No records were imported."
  );
  assert.deepEqual(await readRecords(target), { ...expected, notes: [concurrentlyChanged] });
  const separateCorrect = {
    ...attempt,
    attemptId: "backup-separate-correct-attempt",
    result: "correct",
    submittedAt: 300,
  };
  const noteFromOtherQuestion = { ...note, questionId: "backup-disjoint-note" };
  const correctHistory = {
    schemaVersion: 1,
    attempts: [separateCorrect],
    mistakes: [],
    notes: [],
  };
  await choose(target, { ...correctHistory, notes: [noteFromOtherQuestion] });
  await expect(controls(target).status).toContainText("Preview: 1 new, 0 matching, 1 conflicting");
  await expect(controls(target).restore).toBeDisabled();
  if (process.env.FOLIO_BACKUP_OVERLAP_SCREENSHOT) {
    await target.screenshot({ path: process.env.FOLIO_BACKUP_OVERLAP_SCREENSHOT });
    const review = await target.screenshot({ type: "jpeg", quality: 62 });
    const chunks = review.toString("base64").match(/.{1,8000}/gu);
    for (const [index, chunk] of chunks.entries()) {
      process.stdout.write("FOLIO_BACKUP_CONFLICT_" + index + "=" + chunk + "\n");
    }
  }
  assert.deepEqual(await readRecords(target), { ...expected, notes: [concurrentlyChanged] });

  await choose(target, { ...correctHistory, attempts: [attempt, separateCorrect] });
  await expect(controls(target).status).toContainText("Preview: 0 new, 1 matching, 1 conflicting");
  await expect(controls(target).restore).toBeDisabled();
  await choose(target, { ...exported, attempts: [attempt, separateCorrect], notes: [] });
  await expect(controls(target).status).toContainText("Preview: 0 new, 2 matching, 1 conflicting");
  await expect(controls(target).restore).toBeDisabled();
  assert.deepEqual(await readRecords(target), { ...expected, notes: [concurrentlyChanged] });

  const correctDestination = await createPage();
  await choose(correctDestination, correctHistory);
  await controls(correctDestination).restore.click();
  await expect(controls(correctDestination).status).toContainText("Restored 1 record");
  assert.deepEqual(await readRecords(correctDestination), correctHistory);
  await choose(correctDestination, exported);
  await expect(controls(correctDestination).status).toContainText(
    "Preview: 1 new, 0 matching, 2 conflicting"
  );
  await expect(controls(correctDestination).restore).toBeDisabled();
  assert.deepEqual(await readRecords(correctDestination), correctHistory);

  // Ungraded history has no associated mistake state and can still be merged.
  const ungraded = {
    ...attempt,
    attemptId: "backup-ungraded-attempt",
    result: "ungraded",
    submittedAt: 400,
  };
  await choose(target, { schemaVersion: 1, attempts: [ungraded], mistakes: [], notes: [] });
  await expect(controls(target).status).toContainText("Preview: 1 new, 0 matching, 0 conflicting");
  await controls(target).restore.click();
  await expect(controls(target).status).toContainText("Restored 1 record");
  assert.deepEqual(await readRecords(target), {
    ...expected,
    attempts: [attempt, ungraded],
    notes: [concurrentlyChanged],
  });
  process.stdout.write(
    "PASS: separate graded histories conflict in both directions; ungraded merge remains valid\n"
  );
  process.stdout.write(
    "PASS: actual UI local JSON export, fresh-version restore, reload, repeat, invalid schema, preview conflict and atomic stale-preview refusal; no external transfer\n"
  );
} finally {
  for (const context of contexts) await context.close();
  await browser.close();
}

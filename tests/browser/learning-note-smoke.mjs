import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const origin = "http://127.0.0.1:4175";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await context.newPage();
await page.route("**/*", async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) await route.abort();
  else if (url.pathname === "/fixtures/note-bootstrap/") {
    await route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Synthetic migration setup</title>",
    });
  } else await route.continue();
});
try {
  // Establish the real prior IndexedDB schema on the isolated synthetic origin.
  await page.goto(origin + "/fixtures/note-bootstrap/");
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("folio-learning-records", 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          const attempts = db.createObjectStore("attempts", { keyPath: "attemptId" });
          attempts.createIndex("question-revision", ["questionId", "contentRevision"]);
          db.createObjectStore("mistakes", { keyPath: ["questionId", "contentRevision"] });
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("attempts", "readwrite");
          tx.objectStore("attempts").put({
            attemptId: "synthetic-older-attempt",
            questionId: "synthetic-note-question",
            contentRevision: "fixture-revision-1",
            occurrenceId: null,
            response: null,
            result: "ungraded",
            submittedAt: 100,
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      })
  );
  await page.goto(origin + "/fixtures/learning-note/");
  const editor = page.locator("[data-folio-question-note]");
  const note = editor.getByLabel("Note (plain text)");
  const favorite = editor.getByLabel("Favorite");
  const marked = editor.getByLabel("Mark for review");
  const status = editor.getByRole("status");
  await expect(status).toHaveText("No saved note yet.");
  const preserved = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("folio-learning-records");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("attempts", "readonly");
          const read = tx.objectStore("attempts").get("synthetic-older-attempt");
          tx.oncomplete = () => {
            const result = { version: db.version, id: read.result?.attemptId };
            db.close();
            resolve(result);
          };
          tx.onabort = () => reject(tx.error);
        };
      })
  );
  assert.deepEqual(preserved, { version: 2, id: "synthetic-older-attempt" });
  const syntheticText = "My synthetic note: <b>literal, not HTML</b>";
  await note.fill(syntheticText);
  await favorite.check();
  await marked.check();
  await editor.getByRole("button", { name: "Save note" }).click();
  await expect(status).toHaveText("Saved locally.");
  await page.reload();
  await expect(status).toHaveText("Local note loaded.");
  assert.equal(await note.inputValue(), syntheticText);
  assert.equal(await favorite.isChecked(), true);
  assert.equal(await marked.isChecked(), true);
  if (process.env.FOLIO_NOTE_SCREENSHOT)
    await page.screenshot({ path: process.env.FOLIO_NOTE_SCREENSHOT });
  await editor.getByRole("button", { name: "Delete note" }).click();
  await editor.getByRole("button", { name: "Cancel" }).click();
  assert.equal(await note.inputValue(), syntheticText);
  await editor.getByRole("button", { name: "Delete note" }).click();
  await editor.getByRole("button", { name: "Confirm delete" }).click();
  await expect(status).toHaveText("Deleted locally.");
  await page.reload();
  await expect(status).toHaveText("No saved note yet.");
  assert.equal(await note.inputValue(), "");
  assert.equal(await favorite.isChecked(), false);
  assert.equal(await marked.isChecked(), false);
  process.stdout.write(
    "PASS: actual Starlight note editor, v1 data preserved, v2 note save/favorite/mark, literal text reload, cancel/confirm-delete and empty reload\n"
  );
} finally {
  await context.close();
  await browser.close();
}

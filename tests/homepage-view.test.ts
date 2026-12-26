import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { homepageDisplayState, loadHomepageView } from "../src/lib/homepage-view.ts";
import { activateArchive } from "../scripts/import-archive.mjs";
import { homepageFixture } from "./fixtures/homepage-fixture.mjs";
import { writePackage } from "./fixtures/archive-import-fixture.mjs";

test("unconfigured UI has no invented totals or filesystem path", async () => {
  const view = await loadHomepageView({});
  assert.deepEqual(view, { status: "not-configured" });
  assert(Object.isFrozen(view));
});

test("configured invalid paths remain errors instead of unknown or zero totals", async () => {
  for (const directory of ["", "relative-store", "/nonexistent-original-home-store"]) {
    await assert.rejects(() => loadHomepageView({ FOLIO_HOME_STORE_DIRECTORY: directory }));
  }
});

test("real current reads distinguish inactive, valid empty and nonempty original archives", async t => {
  const root = await fs.mkdtemp(join(tmpdir(), "folio-home-view-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const mode of ["inactive", "empty", "available", "categories-only"]) {
    const storeDirectory = join(root, mode);
    await fs.mkdir(storeDirectory, { mode: 0o700 });
    if (mode !== "inactive") {
      const input = homepageFixture(mode);
      const inputDirectory = join(root, `input-${mode}`);
      await writePackage(inputDirectory, input.files);
      const result = await activateArchive({ inputDirectory, storeDirectory, pin: input.pin });
      assert.ok(result);
      assert.equal(result.status, "ACTIVATED");
    }
    const view = await loadHomepageView({ FOLIO_HOME_STORE_DIRECTORY: storeDirectory });
    if (mode === "inactive") {
      assert.equal(view.status, "no-active-archive");
      if (view.status === "no-active-archive") assert.equal(view.totals, null);
      continue;
    }
    assert.equal(view.status, "available");
    if (view.status !== "available") throw new Error("Expected available model");
    assert.deepEqual(
      view.totals,
      mode === "categories-only"
        ? { documents: 0, categories: 2, occurrences: 0, uniqueQuestions: 0 }
        : mode === "empty"
          ? { documents: 0, categories: 0, occurrences: 0, uniqueQuestions: 0 }
          : { documents: 6, categories: 5, occurrences: 3, uniqueQuestions: 1 }
    );
    assert.equal(homepageDisplayState(view), mode === "empty" ? "empty" : "available");
    assert.equal(view.recentUpdates.status, "unavailable");
    assert.equal(JSON.stringify(view).includes(storeDirectory), false);
  }
});

test("a corrupted stored catalog fails instead of publishing stale homepage figures", async t => {
  const root = await fs.mkdtemp(join(tmpdir(), "folio-home-integrity-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const input = homepageFixture();
  const inputDirectory = join(root, "input"),
    storeDirectory = join(root, "store");
  await fs.mkdir(storeDirectory, { mode: 0o700 });
  await writePackage(inputDirectory, input.files);
  await activateArchive({ inputDirectory, storeDirectory, pin: input.pin });
  await fs.writeFile(
    join(storeDirectory, "versions", input.pin.manifestSha256, "catalog.json"),
    "{}"
  );
  await assert.rejects(() => loadHomepageView({ FOLIO_HOME_STORE_DIRECTORY: storeDirectory }));
});

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { activateArchive, readCurrentArchive } from "../scripts/import-archive.mjs";
import { previewArchiveRelease } from "../scripts/preview-archive-release.mjs";
import { fixture, hash, pack, writePackage } from "./fixtures/archive-import-fixture.mjs";

test("original temporary A/B deployment preview, failed staging retention, actual forward activation and historical hold", async t => {
  const root = await fs.mkdtemp(join(tmpdir(), "folio-release-original-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const activeStoreDirectory = join(root, "active");
  const targetStoreDirectory = join(root, "target");
  const aPath = join(root, "input-a");
  const bPath = join(root, "input-b");
  for (const path of [activeStoreDirectory, targetStoreDirectory])
    await fs.mkdir(path, { mode: 0o700 });
  const a = pack(fixture({ version: "preview-a" }));
  const bInput = fixture({ version: "preview-b" });

  // One genuinely removed original and one explicit withdrawal; no simulated
  // rights resurrection or raw external source.
  const lesson = bInput.rows.documents.find(row => row.id === "doc-lesson");
  bInput.blobs.delete("blobs/" + lesson.blobSha256);
  Object.assign(lesson, {
    delivery: "metadata_only",
    mediaType: null,
    blobSha256: null,
    categoryIds: [],
    assetIds: [],
  });
  const lessonRights = bInput.rows.rights.find(row => row.id === lesson.rightsId);
  Object.assign(lessonRights, {
    decision: "metadata_only",
    grants: ["publish_catalog_metadata"],
    basis: "metadata_permission",
  });
  bInput.rows.questions = [];
  bInput.rows.occurrences = [];
  const removed = bInput.rows.documents.find(row => row.id === "doc-zero");
  bInput.blobs.delete("blobs/" + removed.blobSha256);
  bInput.rows.documents = bInput.rows.documents.filter(row => row.id !== removed.id);
  bInput.rows.rights = bInput.rows.rights.filter(row => row.id !== removed.rightsId);

  const fresh = Buffer.from("This is a new original note.\n");
  const sourceUrl = "https://release-fixture.example.invalid/new";
  bInput.blobs.set("blobs/" + hash(fresh), fresh);
  bInput.rows.rights.push({
    id: "right-new",
    resourceId: "doc-new",
    resourceVersion: "preview-b",
    sourceUrl,
    decision: "full_archive",
    grants: [
      "publish_catalog_metadata",
      "fetch_and_archive_body",
      "parse_body",
      "publish_fulltext_index",
      "redistribute_body",
    ],
    basis: "original",
    evidenceId: "proof-new",
  });
  bInput.rows.documents.push({
    id: "doc-new",
    sourceUrl,
    rightsId: "right-new",
    resourceVersion: "preview-b",
    delivery: "included",
    mediaType: "text/plain",
    blobSha256: hash(fresh),
    title: "Original new",
    categoryIds: [],
    assetIds: [],
  });
  const b = pack(bInput);
  await writePackage(aPath, a.files);
  await writePackage(bPath, b.files);
  await activateArchive({
    inputDirectory: aPath,
    storeDirectory: activeStoreDirectory,
    pin: a.pin,
  });
  await activateArchive({
    inputDirectory: bPath,
    storeDirectory: targetStoreDirectory,
    pin: b.pin,
  });

  const readPointer = directory => fs.readFile(join(directory, "current.json"));
  const previous = await readPointer(activeStoreDirectory);
  const staged = await readPointer(targetStoreDirectory);
  const options = {
    activeStoreDirectory,
    targetStoreDirectory,
    activePin: a.pin,
    targetPin: b.pin,
  };
  const plan = await previewArchiveRelease(options);
  assert.equal(plan.status, "UPDATE_PREVIEW");
  assert.deepEqual(plan.activePin, a.pin);
  assert.deepEqual(plan.targetPin, b.pin);
  assert.deepEqual(plan.delta, {
    addedDocuments: 1,
    removedDocuments: 1,
    changedDocumentOrRightsRows: 4,
    unchangedDocumentAndRightsRows: 0,
    previouslyIncludedNowUnavailable: 2,
    previouslyIndexableNowUnavailable: 2,
    targetBodyIncludedDocuments: 1,
    targetFulltextEligibleDocuments: 1,
  });
  assert.equal(plan.targetRebuildRequired, true);
  assert.deepEqual(plan.rollbackRetention.observedPreviousPin, a.pin);
  assert.equal(plan.rollbackRetention.historicalReactivationAllowed, false);
  assert.equal(plan.wroteStore, false);
  assert.equal(plan.deploymentPerformed, false);
  assert.ok((await readPointer(activeStoreDirectory)).equals(previous));
  assert.ok((await readPointer(targetStoreDirectory)).equals(staged));

  await assert.rejects(
    () => previewArchiveRelease({ ...options, targetPin: a.pin }),
    /TARGET_PIN_MISMATCH/
  );
  const unchanged = await previewArchiveRelease({
    activeStoreDirectory,
    targetStoreDirectory: activeStoreDirectory,
    activePin: a.pin,
    targetPin: a.pin,
  });
  assert.equal(unchanged.targetRebuildRequired, false);
  await assert.rejects(() =>
    activateArchive({ inputDirectory: bPath, storeDirectory: activeStoreDirectory, pin: a.pin })
  );
  assert.ok((await readPointer(activeStoreDirectory)).equals(previous));

  const activated = await activateArchive({
    inputDirectory: bPath,
    storeDirectory: activeStoreDirectory,
    pin: b.pin,
  });
  assert.equal(activated.status, "ACTIVATED");
  assert.equal(activated.previousManifestSha256, a.pin.manifestSha256);
  assert.equal(
    (await readCurrentArchive({ storeDirectory: activeStoreDirectory })).pin.manifestSha256,
    b.pin.manifestSha256
  );
  const finalPointer = await readPointer(activeStoreDirectory);
  const repeated = await activateArchive({
    inputDirectory: bPath,
    storeDirectory: activeStoreDirectory,
    pin: b.pin,
  });
  assert.equal(repeated.status, "UNCHANGED");
  await assert.rejects(
    () =>
      activateArchive({ inputDirectory: aPath, storeDirectory: activeStoreDirectory, pin: a.pin }),
    error => error.code === "HISTORICAL_ACTIVATION_REQUIRES_REVIEW"
  );
  assert.ok((await readPointer(activeStoreDirectory)).equals(finalPointer));
  assert.deepEqual(
    (await fs.readdir(join(activeStoreDirectory, "versions"))).sort(),
    [a.pin.manifestSha256, b.pin.manifestSha256].sort()
  );

  // The original fixture author explicitly supplies a new C version and fresh
  // original-content evidence. This restores the earlier authored content
  // through a NEW reviewed forward package, never by reactivating historical A.
  const restoredInput = fixture({ version: "preview-c-fresh-original" });
  for (const rights of restoredInput.rows.rights) {
    rights.evidenceId = "proof-fresh-original-c-" + rights.resourceId;
  }
  const restored = pack(restoredInput);
  const cPath = join(root, "input-c-fresh-original");
  await writePackage(cPath, restored.files);
  await activateArchive({
    inputDirectory: cPath,
    storeDirectory: targetStoreDirectory,
    pin: restored.pin,
  });
  const restorePlan = await previewArchiveRelease({
    activeStoreDirectory,
    targetStoreDirectory,
    activePin: b.pin,
    targetPin: restored.pin,
  });
  assert.equal(restorePlan.targetPin.datasetVersion, "preview-c-fresh-original");
  assert.equal(restorePlan.targetRebuildRequired, true);
  assert.equal(restorePlan.rollbackRetention.historicalReactivationAllowed, false);
  assert.equal(restorePlan.delta.targetBodyIncludedDocuments, 2);
  assert.ok((await readPointer(activeStoreDirectory)).equals(finalPointer));
  assert.notEqual(restored.pin.manifestSha256, a.pin.manifestSha256);
  const oldBodies = [...a.files.keys()].filter(key => key.startsWith("blobs/")).sort();
  assert.deepEqual(
    [...restored.files.keys()].filter(key => key.startsWith("blobs/")).sort(),
    oldBodies
  );
  const restoredReceipt = await activateArchive({
    inputDirectory: cPath,
    storeDirectory: activeStoreDirectory,
    pin: restored.pin,
  });
  assert.equal(restoredReceipt.status, "ACTIVATED");
  assert.equal(restoredReceipt.previousManifestSha256, b.pin.manifestSha256);
  const restoredCatalog = await readCurrentArchive({ storeDirectory: activeStoreDirectory });
  assert.equal(restoredCatalog.pin.manifestSha256, restored.pin.manifestSha256);
  assert.equal(restoredCatalog.catalog.documents.filter(row => row.bodyIncluded).length, 2);
  assert.deepEqual(
    (await fs.readdir(join(activeStoreDirectory, "versions"))).sort(),
    [a.pin.manifestSha256, b.pin.manifestSha256, restored.pin.manifestSha256].sort()
  );
});

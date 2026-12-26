import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  buildHomepageData,
  readCurrentHomepageData,
  HomepageDataError,
  type HomepageDataOptions,
} from "../src/lib/learning-home-data.ts";
import { ArchiveContractError, type TrustedArchivePin } from "../src/lib/archive-adapter.ts";
import { activateArchive, ArchiveImportError } from "../scripts/import-archive.mjs";
import {
  fixture as originalFixture,
  pack,
  writePackage,
} from "./fixtures/archive-import-fixture.mjs";

interface FixtureResource {
  id: string;
  sourceUrl: string;
  rightsId: string;
  resourceVersion: string;
  delivery: string;
  mediaType: string | null;
  blobSha256: string | null;
}
interface FixtureDocument extends FixtureResource {
  title: string | null;
  categoryIds: string[];
  assetIds: string[];
}
interface Fixture {
  rows: {
    rights: {
      id: string;
      resourceId: string;
      resourceVersion: string;
      sourceUrl: string;
      decision: string;
      grants: string[];
      basis: string;
      evidenceId: string | null;
    }[];
    categories: { id: string; label: string; parentId: string | null }[];
    knowledge_points: { id: string; label: string; categoryIds: string[] }[];
    documents: FixtureDocument[];
    assets: FixtureResource[];
    questions: { id: string; primaryOccurrenceId: string; knowledgePointIds: string[] }[];
    occurrences: {
      id: string;
      questionId: string;
      documentId: string;
      startByte: number;
      endByte: number;
      fragmentSha256: string;
    }[];
  };
  blobs: Map<string, Uint8Array>;
  version: string;
}
// The unchanged JavaScript fixture starts empty arrays without JSDoc types.
// Give only that original helper boundary an explicit mutable test shape.
function fixture(options?: { version?: string; body?: string; mediaType?: string }): Fixture {
  return originalFixture(options) as unknown as Fixture;
}
function row<T extends { id: string }>(rows: T[], id: string): T {
  const value = rows.find(item => item.id === id);
  assert.ok(value);
  return value;
}

function input(value = fixture()) {
  const result = pack(value);
  return { files: result.files, pin: result.pin as TrustedArchivePin };
}
function model(value = fixture(), options: HomepageDataOptions = {}) {
  const { files, pin } = input(value);
  return buildHomepageData(files, pin, options);
}
function category(result: ReturnType<typeof model>, id: string) {
  const row = result.categories.find(item => item.id === id);
  assert.ok(row);
  return row;
}
function multi() {
  const value = fixture();
  value.rows.categories.push(
    { id: "cat-branch", label: "Second branch", parentId: "cat-original" },
    { id: "cat-independent", label: "Independent root", parentId: null },
    { id: "cat-empty", label: "Empty category", parentId: null }
  );
  const lesson = row(value.rows.documents, "doc-lesson");
  lesson.categoryIds = ["cat-original", "cat-addition", "cat-branch", "cat-independent"];
  const sourceUrl = "https://original-import.example.invalid/second";
  value.rows.documents.push({
    ...lesson,
    id: "doc-second",
    title: "Original second occurrence",
    sourceUrl,
    rightsId: "right-second",
    categoryIds: ["cat-branch"],
  });
  value.rows.rights.push({
    ...row(value.rows.rights, "right-lesson"),
    id: "right-second",
    resourceId: "doc-second",
    sourceUrl,
    evidenceId: "proof-second",
  });
  const first = value.rows.occurrences[0];
  value.rows.occurrences.push(
    { ...first, id: "occ-repeat" },
    { ...first, id: "occ-cross", documentId: "doc-second" },
    { ...first, id: "occ-other", documentId: "doc-second", questionId: "q-other" }
  );
  value.rows.questions.push({
    id: "q-other",
    primaryOccurrenceId: "occ-other",
    knowledgePointIds: [],
  });
  return value;
}
function homeError(code: string) {
  return (error: unknown) => error instanceof HomepageDataError && error.code === code;
}
function contractError(code: string) {
  return (error: unknown) => error instanceof ArchiveContractError && error.code === code;
}
async function store(t: TestContext) {
  const root = await fs.mkdtemp(join(tmpdir(), "folio-home-data-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const directory = join(root, "store");
  await fs.mkdir(directory, { mode: 0o700 });
  return { root, directory };
}
async function activate(root: string, directory: string, name: string, value = fixture()) {
  const packaged = input(value);
  const inputDirectory = join(root, name);
  await writePackage(inputDirectory, packaged.files);
  const receipt = await activateArchive({
    inputDirectory,
    storeDirectory: directory,
    pin: packaged.pin,
  });
  assert.ok(receipt);
  assert.equal(receipt.status, "ACTIVATED");
  return packaged;
}

test("totals bind the actual public pin and retain every delivery state", () => {
  const packaged = input();
  const result = buildHomepageData(packaged.files, packaged.pin);
  assert.equal(result.source, "validated-input");
  assert.equal(result.snapshot.manifestSha256, packaged.pin.manifestSha256);
  assert.deepEqual(result.totals, {
    documents: 5,
    categories: 2,
    occurrences: 1,
    uniqueQuestions: 1,
  });
  assert.deepEqual(result.contributions.deliveryCounts, {
    included: 2,
    metadata_only: 1,
    blocked: 1,
    unresolved: 1,
    not_archived: 0,
  });
  assert.equal(result.denominator, "records-in-the-validated-public-package");
  assert.equal(result.unregisteredQuestionTotal, null);
  assert.deepEqual(result.contributions.questionIds, ["q-addition"]);
});

test("root, child and multiple-root membership cannot double-count documents or questions", () => {
  const result = model(multi());
  assert.deepEqual(result.totals, {
    documents: 6,
    categories: 5,
    occurrences: 4,
    uniqueQuestions: 2,
  });
  const root = category(result, "cat-original");
  assert.equal(root.direct.counts.documents, 1);
  assert.equal(root.direct.counts.occurrences, 2);
  assert.equal(root.subtree.counts.documents, 2);
  assert.equal(root.subtree.counts.occurrences, 4);
  assert.equal(root.subtree.counts.uniqueQuestions, 2);
  assert.deepEqual(root.subtree.documentIds, ["doc-lesson", "doc-second"]);
  assert.deepEqual(root.subtree.questionIds, ["q-addition", "q-other"]);
  assert.equal(category(result, "cat-addition").subtree.counts.uniqueQuestions, 1);
  assert.equal(category(result, "cat-branch").subtree.counts.occurrences, 4);
  assert.equal(category(result, "cat-independent").subtree.counts.documents, 1);
  assert.equal(result.contributions.counts.uniqueQuestions, 2);
  assert.equal(result.contributions.occurrenceIds.length, 4);
  assert.equal(result.unclassified.counts.documents, 4);
  const roots = result.categories.filter(item => item.parentId === null);
  assert.equal(
    roots.reduce((sum, item) => sum + item.subtree.counts.documents, 0),
    3
  );
  assert.notEqual(3 + result.unclassified.counts.documents, result.totals.documents);
});

test("unclassified, empty categories and documents with no registered occurrences stay explicit", () => {
  const result = model(multi());
  assert.equal(category(result, "cat-empty").subtree.counts.documents, 0);
  assert.deepEqual(category(result, "cat-empty").subtree.questionIds, []);
  assert.deepEqual(result.unclassified.documentIds, [
    "doc-blocked",
    "doc-catalog",
    "doc-unknown",
    "doc-zero",
  ]);
  assert.equal(result.unclassified.counts.documentsWithoutOccurrences, 4);
  assert.equal(result.unclassified.counts.fulltextIneligibleDocuments, 3);
  assert.equal(result.contributions.counts.documentsWithOccurrences, 2);
});

test("permission ineligibility and a missing title do not become invented zero-question certainty", () => {
  const value = fixture();
  const note = row(value.rows.documents, "doc-zero");
  note.categoryIds = ["cat-addition"];
  note.title = null;
  row(value.rows.rights, "right-zero").grants = [
    "publish_catalog_metadata",
    "fetch_and_archive_body",
    "redistribute_body",
  ];
  const result = model(value);
  assert.deepEqual(result.untitledDocumentIds, ["doc-zero"]);
  assert.equal(category(result, "cat-addition").direct.counts.documents, 2);
  assert.equal(category(result, "cat-addition").direct.counts.fulltextIneligibleDocuments, 1);
  assert.equal(category(result, "cat-addition").direct.counts.documentsWithoutOccurrences, 1);
  assert.equal(result.unregisteredQuestionTotal, null);
  assert.equal(
    result.questionCounts,
    "distinct-registered-question-ids-not-all-questions-in-bodies"
  );
});

test("row and classification order do not change the deterministic contribution model", () => {
  const first = multi();
  const second = structuredClone(first);
  for (const rows of Object.values(second.rows)) rows.reverse();
  for (const document of second.rows.documents) document.categoryIds.reverse();
  const a = model(first),
    b = model(second);
  assert.notEqual(a.snapshot.manifestSha256, b.snapshot.manifestSha256);
  assert.deepEqual(a.categories, b.categories);
  assert.deepEqual(a.contributions, b.contributions);
  assert.deepEqual(a.unclassified, b.unclassified);
  assert.deepEqual(a.rootCategoryIds, ["cat-empty", "cat-independent", "cat-original"]);
});

test("absent timestamps are unavailable even when version strings look like dates", () => {
  const value = fixture({ version: "2099-12-31" });
  const result = model(value);
  assert.deepEqual(result.recentUpdates, {
    status: "unavailable",
    reason: "no-timestamps-in-exchange-v0.1.0",
    items: null,
    sortOrder: null,
  });
  assert.deepEqual(result.comparison, { status: "not-requested" });
  assert.equal(JSON.stringify(result).includes("updatedAt"), false);
});

test("a complete empty package has zero counts and differs from missing input", () => {
  const value = fixture();
  for (const rows of Object.values(value.rows)) rows.length = 0;
  value.blobs.clear();
  const result = model(value, { maxAggregationWork: 0 });
  assert.equal(result.status, "available");
  assert.deepEqual(result.totals, {
    documents: 0,
    categories: 0,
    occurrences: 0,
    uniqueQuestions: 0,
  });
  assert.deepEqual(result.categories, []);
  assert.equal(result.aggregationWork.used, 0);
  const { pin } = input(value);
  assert.throws(() => buildHomepageData(new Map(), pin), contractError("missing-file"));
});

test("a tighter work budget rejects before unbounded category membership expansion", () => {
  const value = multi();
  const full = model(value);
  assert.deepEqual(model(value, { maxAggregationWork: full.aggregationWork.used }), {
    ...full,
    aggregationWork: { used: full.aggregationWork.used, maximum: full.aggregationWork.used },
  });
  assert.throws(
    () => model(value, { maxAggregationWork: full.aggregationWork.used - 1 }),
    homeError("aggregation-work-limit")
  );
  for (const maximum of [-1, 0.5, NaN, Infinity, 1_000_001, null, true, "100"]) {
    assert.throws(
      () => model(value, { maxAggregationWork: maximum as number }),
      homeError("aggregation-limit")
    );
  }
  assert.throws(
    () => model(value, { dateOrder: "newest" } as HomepageDataOptions),
    homeError("options")
  );
});

test("deep archive category chains use iterative bounded aggregation", () => {
  const value = fixture();
  let parent = "cat-addition";
  for (let index = 0; index < 2048; index += 1) {
    const id = `cat-chain-${index}`;
    value.rows.categories.push({ id, label: `Original branch ${index}`, parentId: parent });
    parent = id;
  }
  row(value.rows.documents, "doc-lesson").categoryIds = [parent];
  const result = model(value);
  assert.equal(result.categories.length, 2050);
  assert.equal(category(result, "cat-original").subtree.counts.documents, 1);
  assert.equal(category(result, parent).direct.counts.uniqueQuestions, 1);
  assert.throws(
    () => model(value, { maxAggregationWork: 3000 }),
    homeError("aggregation-work-limit")
  );
});

test("forged pins, modified tables and revoked metadata grants still pass through F005 rejection", () => {
  const packaged = input();
  assert.throws(
    () => buildHomepageData(packaged.files, { ...packaged.pin, manifestSha256: "0".repeat(64) }),
    contractError("manifest-pin")
  );
  packaged.files.get("documents.jsonl")![0] ^= 1;
  assert.throws(() => buildHomepageData(packaged.files, packaged.pin), contractError("table-hash"));
  const denied = fixture();
  row(denied.rows.rights, "right-blocked").grants = [];
  assert.throws(() => model(denied), contractError("catalog-grant"));
  const cycle = fixture();
  cycle.rows.categories[0].parentId = "cat-addition";
  assert.throws(() => model(cycle), contractError("category-cycle"));
});

test("comparison is explicitly between caller-selected snapshots and exposes only current changed identifiers", () => {
  const oldValue = fixture();
  oldValue.version = "release-2099";
  const removed = row(oldValue.rows.documents, "doc-catalog");
  removed.title = "Original retired catalog label";
  const next = structuredClone(oldValue);
  next.version = "release-1900";
  next.rows.documents = next.rows.documents.filter(item => item.id !== "doc-catalog");
  next.rows.rights = next.rows.rights.filter(item => item.id !== "right-catalog");
  next.rows.documents.push({
    ...removed,
    id: "doc-added",
    title: "Original added label",
    rightsId: "right-added",
    sourceUrl: "https://original-import.example.invalid/added",
  });
  next.rows.rights.push({
    ...row(oldValue.rows.rights, "right-catalog"),
    id: "right-added",
    resourceId: "doc-added",
    sourceUrl: "https://original-import.example.invalid/added",
    evidenceId: "proof-added",
  });
  row(next.rows.documents, "doc-lesson").title = "Original renamed lesson";
  row(next.rows.documents, "doc-zero").categoryIds = ["cat-addition"];
  const before = input(oldValue);
  const result = model(next, { compareFrom: before });
  assert.equal(result.comparison.status, "available");
  if (result.comparison.status !== "available") throw new Error("comparison missing");
  assert.equal(result.comparison.chronologicalOrder, "not-inferred");
  assert.equal(result.comparison.from.datasetVersion, "release-2099");
  assert.equal(result.comparison.to.datasetVersion, "release-1900");
  assert.deepEqual(result.comparison.addedDocumentIds, ["doc-added"]);
  assert.equal(result.comparison.removedDocuments, 1);
  assert.deepEqual(result.comparison.changedDocuments, [
    { id: "doc-lesson", fields: ["title"] },
    { id: "doc-zero", fields: ["categoryIds"] },
  ]);
  assert.deepEqual(result.comparison.totalsDelta, {
    documents: 0,
    categories: 0,
    occurrences: 0,
    uniqueQuestions: 0,
  });
  const text = JSON.stringify(result);
  assert.equal(text.includes("Original retired catalog label"), false);
  assert.equal(text.includes("doc-catalog"), false);
  assert.equal(text.includes(removed.sourceUrl), false);
});

test("reordered category and asset lists do not masquerade as metadata changes", () => {
  const oldValue = multi();
  const next = structuredClone(oldValue);
  for (const document of next.rows.documents) {
    document.categoryIds.reverse();
    document.assetIds.reverse();
  }
  const result = model(next, { compareFrom: input(oldValue) });
  assert.equal(result.comparison.status, "available");
  if (result.comparison.status === "available") {
    assert.deepEqual(result.comparison.changedDocuments, []);
    assert.deepEqual(result.comparison.addedDocumentIds, []);
    assert.equal(result.comparison.removedDocuments, 0);
  }
});

test("metadata comparison does not claim to detect body changes or establish recency", () => {
  const before = fixture();
  const next = fixture({
    body: "# Original practice\n\nCompute 4 + 5.\n\nAnswer: 9.\n\nOriginal new note.\n",
  });
  const result = model(next, { compareFrom: input(before) });
  assert.equal(result.comparison.status, "available");
  if (result.comparison.status === "available") {
    assert.notEqual(result.comparison.from.manifestSha256, result.comparison.to.manifestSha256);
    assert.equal(result.comparison.scope, "public-document-metadata");
    assert.deepEqual(result.comparison.changedDocuments, []);
  }
  assert.equal(result.recentUpdates.items, null);
});

test("the comparison package has its own required pin and cannot supply a fabricated catalog", () => {
  const before = input();
  assert.throws(
    () =>
      model(fixture(), {
        compareFrom: { ...before, pin: { ...before.pin, manifestSha256: "1".repeat(64) } },
      }),
    contractError("manifest-pin")
  );
  assert.throws(
    () => model(fixture(), { compareFrom: { catalog: {} } as unknown as typeof before }),
    homeError("comparison-input")
  );
  assert.throws(
    () => model(fixture(), { compareFrom: null as unknown as typeof before }),
    homeError("comparison-input")
  );
});

test("returned models own frozen data and omit source body and sourceUrl fields", () => {
  const packaged = input(multi());
  const result = buildHomepageData(packaged.files, packaged.pin);
  const text = JSON.stringify(result);
  for (const raw of packaged.files.values()) raw.fill(0);
  assert.equal(JSON.stringify(result), text);
  assert.throws(() => (result.contributions.documentIds as string[]).push("doc-forged"), TypeError);
  assert.throws(() => {
    (result.totals as { documents: number }).documents = 100;
  }, TypeError);
  assert.equal(text.includes("Compute 4 + 5"), false);
  assert.equal(text.includes("https://"), false);
});

test("no source URL is fetched while projecting a public snapshot", t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", () => {
    calls += 1;
    throw new Error("network forbidden in test");
  });
  const result = model();
  assert.equal(result.totals.documents, 5);
  assert.equal(calls, 0);
});

test("actual current-store reads distinguish no active archive from an activated empty dataset", async t => {
  const { root, directory } = await store(t);
  const missing = await readCurrentHomepageData({ storeDirectory: directory });
  assert.equal(missing.status, "no-active-archive");
  assert.equal(missing.totals, null);
  const value = fixture();
  for (const rows of Object.values(value.rows)) rows.length = 0;
  value.blobs.clear();
  const packaged = await activate(root, directory, "empty-input", value);
  const result = await readCurrentHomepageData({
    storeDirectory: directory,
    maxAggregationWork: 0,
  });
  assert.equal(result.status, "available");
  assert.equal(result.source, "observed-current");
  assert.equal(result.snapshot?.manifestSha256, packaged.pin.manifestSha256);
  assert.equal(result.totals?.documents, 0);
});

test("current aggregation follows real activation and leaves all current bytes unchanged", async t => {
  const { root, directory } = await store(t);
  const first = await activate(root, directory, "first", multi());
  const pointer = await fs.readFile(join(directory, "current.json"));
  const before = await fs.readdir(directory);
  const result = await readCurrentHomepageData({ storeDirectory: directory });
  assert.equal(result.status, "available");
  assert.equal(result.snapshot?.manifestSha256, first.pin.manifestSha256);
  assert.equal(result.totals?.uniqueQuestions, 2);
  assert.deepEqual(await fs.readFile(join(directory, "current.json")), pointer);
  assert.deepEqual(await fs.readdir(directory), before);
  const next = fixture({ version: "original-v2" });
  const second = await activate(root, directory, "second", next);
  const updated = await readCurrentHomepageData({ storeDirectory: directory });
  assert.equal(updated.snapshot?.manifestSha256, second.pin.manifestSha256);
  assert.equal(updated.totals?.documents, 5);
});

test("tampered stored catalog data is rejected instead of becoming homepage statistics", async t => {
  const { root, directory } = await store(t);
  const packaged = await activate(root, directory, "input");
  const path = join(directory, "versions", packaged.pin.manifestSha256, "catalog.json");
  await fs.writeFile(path, '{"counts":{"documents":999999}}\n');
  await assert.rejects(
    () => readCurrentHomepageData({ storeDirectory: directory }),
    (error: unknown) => error instanceof ArchiveImportError && error.code === "VERSION_INTEGRITY"
  );
});

test("async current reads own comparison bytes and configuration before yielding", async t => {
  const { root, directory } = await store(t);
  const current = await activate(root, directory, "input");
  const previous = input();
  const options = { storeDirectory: directory, compareFrom: previous, maxAggregationWork: 1000 };
  const pending = readCurrentHomepageData(options);
  previous.files.get("manifest.json")!.fill(0);
  options.maxAggregationWork = 0;
  const result = await pending;
  assert.equal(result.status, "available");
  if (result.status !== "available") throw new Error("current missing");
  assert.equal(result.snapshot.manifestSha256, current.pin.manifestSha256);
  assert.equal(result.aggregationWork.maximum, 1000);
  assert.equal(result.comparison.status, "available");
});

test("missing or invalid stores remain errors and never turn into fabricated zero totals", async t => {
  const { root } = await store(t);
  await assert.rejects(
    () => readCurrentHomepageData({ storeDirectory: join(root, "does-not-exist") }),
    ArchiveImportError
  );
  await assert.rejects(
    () => readCurrentHomepageData({ storeDirectory: "relative-store" }),
    ArchiveImportError
  );
});

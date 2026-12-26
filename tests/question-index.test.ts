/** Newly authored synthetic cases, not source articles, exam bodies or user data. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { ArchiveContractError } from "../src/lib/archive-adapter.ts";
import { projectArchiveQuestionIndex } from "../src/lib/question-index.ts";

const hash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const encode = (v: unknown) => Buffer.from(JSON.stringify(v));
const PUBLIC = [
  "publish_catalog_metadata",
  "fetch_and_archive_body",
  "parse_body",
  "publish_fulltext_index",
  "redistribute_body",
];

function fixture({
  datasetVersion = "synthetic-v1",
  resourceVersion = "source-v1",
  privateOnly = false,
} = {}) {
  const files = new Map<string, Uint8Array>();
  const tables: Record<string, Record<string, unknown>[]> = Object.fromEntries(
    [
      "rights",
      "categories",
      "knowledge_points",
      "documents",
      "assets",
      "questions",
      "occurrences",
    ].map(k => [k, []])
  );
  const raw = Buffer.from("合成定位片段\n原始样例第二行\n", "utf8");
  const fragment = Buffer.from("合成定位片段\n");
  const blobSha256 = hash(raw);
  files.set("blobs/" + blobSha256, raw);
  for (const k of ["first", "second"]) {
    const id = "doc-" + k,
      sourceUrl = "https://question-index.example.invalid/" + k + "/";
    const rightsId = "right-" + k;
    tables.documents.push({
      id,
      sourceUrl,
      title: "Original synthetic document",
      rightsId,
      delivery: "included",
      resourceVersion,
      mediaType: "text/plain",
      blobSha256,
      categoryIds: [],
      assetIds: [],
    });
    tables.rights.push({
      id: rightsId,
      resourceId: id,
      sourceUrl,
      resourceVersion,
      decision: "full_archive",
      basis: "original",
      evidenceId: "proof-" + k,
      grants: privateOnly ? ["fetch_and_archive_body", "parse_body"] : [...PUBLIC],
    });
  }
  tables.questions.push({
    id: "q-synthetic",
    primaryOccurrenceId: "occ-first",
    knowledgePointIds: [],
  });
  tables.occurrences.push(
    {
      id: "occ-second",
      questionId: "q-synthetic",
      documentId: "doc-second",
      startByte: 0,
      endByte: fragment.length,
      fragmentSha256: hash(fragment),
    },
    {
      id: "occ-first",
      questionId: "q-synthetic",
      documentId: "doc-first",
      startByte: 0,
      endByte: fragment.length,
      fragmentSha256: hash(fragment),
    },
    // A distinct producer occurrence in one source remains distinct.
    {
      id: "occ-third",
      questionId: "q-synthetic",
      documentId: "doc-first",
      startByte: fragment.length,
      endByte: raw.length,
      fragmentSha256: hash(raw.subarray(fragment.length)),
    }
  );
  const manifest = {
    schemaVersion: "0.1.0",
    datasetVersion,
    audience: privateOnly ? "private" : "public",
    tables: {} as Record<string, { rows: number; sha256: string }>,
  };
  function repin() {
    for (const [k, rows] of Object.entries(tables)) {
      const b = Buffer.from(rows.map(v => JSON.stringify(v) + "\n").join(""));
      files.set(k + ".jsonl", b);
      manifest.tables[k] = { rows: rows.length, sha256: hash(b) };
    }
    const b = encode(manifest);
    files.set("manifest.json", b);
    return { manifestSha256: hash(b), datasetVersion, audience: "public" as const };
  }
  return { files, tables, manifest, repin, raw };
}

const rejected = (code: string) => (error: unknown) =>
  error instanceof ArchiveContractError && error.code === code;

test("one producer identity retains all exact occurrences across sources", () => {
  const f = fixture(),
    pin = f.repin();
  const x = projectArchiveQuestionIndex(f.files, pin),
    q = x.questions[0]!;
  assert.equal(x.registeredQuestionCount, 1);
  assert.equal(x.registeredOccurrenceCount, 3);
  assert.equal(q.primaryOccurrenceId, "occ-first");
  assert.deepEqual(
    q.occurrences.map(o => o.id),
    ["occ-first", "occ-second", "occ-third"]
  );
  assert.equal(q.occurrences[0]!.documentId, "doc-first");
  assert.equal(q.occurrences[1]!.documentId, "doc-second");
  for (const row of q.occurrences) {
    const s = row.sourceSpan;
    assert.equal(hash(f.raw.subarray(s.startByte, s.endByte)), s.fragmentSha256);
    assert.equal(row.sourceVersion, "source-v1");
  }
  assert.equal(q.questionRevision, null);
  for (const value of [
    q.questionType,
    q.prompt,
    q.options,
    q.sharedMaterial,
    q.subquestions,
    q.answer,
    q.analysis,
  ])
    assert.equal(value, null);
  assert.equal(q.contentStatus, "STRUCTURE_UNAVAILABLE_IN_WIRE_V0_1");
  assert.equal(q.exerciseRenderable, false);
  assert.ok(
    Object.isFrozen(x) &&
      Object.isFrozen(q) &&
      Object.isFrozen(q.occurrences) &&
      Object.isFrozen(q.occurrences[0]!.sourceSpan)
  );
  assert.ok(!JSON.stringify(x).includes("合成定位片段"));
});

test("dataset and literal source versions remain separate, no invented migration", () => {
  const f = fixture(),
    p = f.repin();
  const old = projectArchiveQuestionIndex(f.files, p);
  const g = fixture({ datasetVersion: "synthetic-v2", resourceVersion: "source-v2" });
  const modern = projectArchiveQuestionIndex(g.files, g.repin());
  assert.equal(old.questions[0]!.id, modern.questions[0]!.id);
  assert.notEqual(old.datasetVersion, modern.datasetVersion);
  assert.notEqual(old.manifestSha256, modern.manifestSha256);
  assert.equal(old.questions[0]!.occurrences[0]!.sourceVersion, "source-v1");
  assert.equal(modern.questions[0]!.occurrences[0]!.sourceVersion, "source-v2");
  assert.throws(() => projectArchiveQuestionIndex(g.files, p), rejected("manifest-pin"));
});

test("invalid UTF8-source fragment digest and dangling primary are rejected", () => {
  const f = fixture();
  f.tables.occurrences![0].fragmentSha256 = "0".repeat(64);
  assert.throws(() => projectArchiveQuestionIndex(f.files, f.repin()), rejected("fragment-hash"));
  const g = fixture();
  g.tables.questions![0].primaryOccurrenceId = "occ-absent";
  assert.throws(
    () => projectArchiveQuestionIndex(g.files, g.repin()),
    rejected("dangling-reference")
  );
  const split = fixture();
  split.tables.occurrences![0].startByte = 1;
  split.tables.occurrences![0].fragmentSha256 = hash(
    split.raw.subarray(1, Number(split.tables.occurrences![0].endByte))
  );
  assert.throws(
    () => projectArchiveQuestionIndex(split.files, split.repin()),
    rejected("invalid-utf8")
  );
});

test("private package rejected despite matching digest; label alone cannot grant public", () => {
  const f = fixture({ privateOnly: true });
  assert.throws(
    () => projectArchiveQuestionIndex(f.files, f.repin()),
    rejected("destination-version")
  );
  f.manifest.audience = "public";
  assert.throws(() => projectArchiveQuestionIndex(f.files, f.repin()), rejected("catalog-grant"));
  const g = fixture();
  g.tables.rights![0].grants = PUBLIC.filter(x => x !== "publish_fulltext_index");
  assert.throws(
    () => projectArchiveQuestionIndex(g.files, g.repin()),
    rejected("occurrence-grant")
  );
});

test("extra structured answer field is not ingested into the v0.1 producer wire", () => {
  const f = fixture();
  f.tables.questions![0].answer = "SYNTHETIC-UNBOUND-ANSWER";
  assert.throws(
    () => projectArchiveQuestionIndex(f.files, f.repin()),
    error =>
      error instanceof ArchiveContractError && !error.message.includes("SYNTHETIC-UNBOUND-ANSWER")
  );
});

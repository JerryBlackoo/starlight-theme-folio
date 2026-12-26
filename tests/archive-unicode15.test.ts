import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { ArchiveContractError, validateArchiveExchange } from "../src/lib/archive-adapter.ts";
import { ARCHIVE_UNICODE_VERSION, isArchivePrintable } from "../src/lib/archive-unicode15.ts";

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const tables = [
  "rights",
  "categories",
  "knowledge_points",
  "documents",
  "assets",
  "questions",
  "occurrences",
];

// Original synthetic data only. The pin is created here solely for these tests;
// a production caller must obtain it from its independent trusted release.
function originalPackage(title: string, sourceUrl = "https://unicode.example.invalid/original") {
  const body = Buffer.from("Original Unicode fixture. \u{1fae9}\n", "utf8");
  const rows: Record<string, unknown[]> = {
    rights: [
      {
        id: "right-unicode",
        resourceId: "doc-unicode",
        resourceVersion: "v1",
        sourceUrl,
        decision: "full_archive",
        grants: ["publish_catalog_metadata", "fetch_and_archive_body", "redistribute_body"],
        basis: "original",
        evidenceId: "proof-unicode",
      },
    ],
    categories: [{ id: "cat-unicode", label: "\u{1fae9}", parentId: null }],
    knowledge_points: [],
    documents: [
      {
        id: "doc-unicode",
        title,
        sourceUrl,
        rightsId: "right-unicode",
        delivery: "included",
        mediaType: "text/plain",
        blobSha256: sha(body),
        resourceVersion: "v1",
        categoryIds: ["cat-unicode"],
        assetIds: [],
      },
    ],
    assets: [],
    questions: [],
    occurrences: [],
  };
  const files = new Map<string, Uint8Array>();
  const counts: Record<string, { rows: number; sha256: string }> = {};
  for (const name of tables) {
    const raw = Buffer.from(rows[name]!.map(row => JSON.stringify(row) + "\n").join(""));
    files.set(name + ".jsonl", raw);
    counts[name] = { rows: rows[name]!.length, sha256: sha(raw) };
  }
  files.set("blobs/" + sha(body), body);
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: "0.1.0",
      datasetVersion: "unicode-original-v1",
      audience: "public",
      tables: counts,
    })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: {
      manifestSha256: sha(manifest),
      datasetVersion: "unicode-original-v1",
      audience: "public" as const,
    },
  };
}

test("Unicode 15 classification matches the complete independently checked repertoire", () => {
  assert.equal(ARCHIVE_UNICODE_VERSION, "15.0.0");
  const classifications = new Uint8Array(0x110000);
  let printable = 0;
  for (let cp = 0; cp < classifications.length; cp += 1) {
    const allowed = isArchivePrintable(String.fromCodePoint(cp));
    classifications[cp] = Number(allowed);
    printable += Number(allowed);
  }
  // Full-domain bitmap from the pinned official data, independently equal to
  // Python 3.12.16 / Unicode 15.0 str.isprintable for every code point.
  assert.equal(printable, 148998);
  assert.equal(
    sha(classifications),
    "a24a109bc8e347f9490466c59e4160d0dc9dd1006a5be9a4c91af71cd2e7fa99"
  );
});

test("existing scripts, combining marks, Unicode 15 additions and ASCII space are retained", () => {
  for (const value of [
    "",
    " ",
    "读书",
    "e\u0301",
    "Ελληνικά",
    "\u{1f600}",
    "\u{1fae8}",
    "\u{11f02}",
    "\u{1e4d0}",
  ]) {
    assert.equal(isArchivePrintable(value), true, JSON.stringify(value));
  }
});

test("all disallowed categories and characters assigned after the common version stay rejected", () => {
  for (const value of [
    "\u0000",
    "\t",
    "\u0085",
    "\u00a0",
    "\u2028",
    "\u200d",
    "\ue000",
    "\ud800",
    "\udfff",
    "\u0378",
    "\ufdd0",
    "\u{10ffff}",
    "\u{2ebf0}",
    "\u{1fae9}",
    "\u{16ea0}",
  ]) {
    assert.equal(isArchivePrintable(value), false, JSON.stringify(value));
  }
});

test("catalog titles use the fixed repertoire and still count astral code points", () => {
  for (const title of ["Original exercise", "读书 \u{1fae8}", "\u{1f600}".repeat(256)]) {
    const { files, pin } = originalPackage(title);
    assert.equal(validateArchiveExchange(files, pin).documents[0]!.title, title);
  }
  for (const title of ["\u{1fae9}", "\u{2ebf0}", "\u{16ea0}", "\u{1f600}".repeat(257), " "]) {
    const { files, pin } = originalPackage(title);
    assert.throws(
      () => validateArchiveExchange(files, pin),
      error => error instanceof ArchiveContractError && error.code === "shape-documents"
    );
  }
});

test("bound canonical URLs reject newer repertoire while preserving prior NFKC path checks", () => {
  for (const path of ["/%E8%AF%BB%E4%B9%A6", "/%F0%9F%AB%A8", "/original%20exercise"]) {
    const sourceUrl = "https://unicode.example.invalid" + path;
    const { files, pin } = originalPackage("Original exercise", sourceUrl);
    assert.equal(validateArchiveExchange(files, pin).documents[0]!.sourceUrl, sourceUrl);
  }
  for (const path of ["/%F0%9F%AB%A9", "/%F0%AE%AF%B0", "/%EF%BC%8F", "/%EF%BC%85", "/%C2%A0"]) {
    const { files, pin } = originalPackage(
      "Original exercise",
      "https://unicode.example.invalid" + path
    );
    assert.throws(
      () => validateArchiveExchange(files, pin),
      error => error instanceof ArchiveContractError && error.code === "url-path"
    );
  }
});

test("the printable fix does not reinterpret labels, source bodies or grants", () => {
  const { files, pin } = originalPackage("Original exercise");
  const snapshot = [...files].map(([name, bytes]) => [name, sha(bytes)]);
  const result = validateArchiveExchange(files, pin);
  assert.equal(result.categories[0]!.label, "\u{1fae9}");
  assert.equal(result.documents[0]!.bodyIncluded, true);
  assert.equal(result.documents[0]!.fulltextEligible, false);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(JSON.stringify(result).includes("Original Unicode fixture"), false);
  assert.deepEqual(
    [...files].map(([name, bytes]) => [name, sha(bytes)]),
    snapshot
  );
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { ArchiveContractError, validateArchiveExchange } from "../src/lib/archive-adapter.ts";

const b = (s: string) => Buffer.from(s, "utf8");
const h = (a: Uint8Array) => createHash("sha256").update(a).digest("hex");
const tables = [
  "rights",
  "categories",
  "knowledge_points",
  "documents",
  "assets",
  "questions",
  "occurrences",
] as const;
type Table = (typeof tables)[number];
type Row = Record<string, unknown>;
type Rows = Record<Table, Row[]>;
const allGrants = [
  "publish_catalog_metadata",
  "fetch_and_archive_body",
  "parse_body",
  "publish_fulltext_index",
  "redistribute_body",
];
const body = b("合成练习\n求 2 + 3。\n");
const fragment = b("求 2 + 3。");
const offset = body.indexOf(fragment);
const fixtureSource = (path: string) => `https://fictional-study.example.invalid/${path}`;
function newRows(): Rows {
  const doc = "doc-local-fixture";
  const asset = "asset-local-fixture";
  const metadata = "doc-catalog-fixture";
  return {
    rights: [
      {
        id: "right-doc-fixture",
        resourceId: doc,
        resourceVersion: "v1",
        sourceUrl: fixtureSource("lesson"),
        decision: "full_archive",
        grants: [...allGrants],
        basis: "original",
        evidenceId: "proof-local-fixture",
      },
      {
        id: "right-meta-fixture",
        resourceId: metadata,
        resourceVersion: "v1",
        sourceUrl: fixtureSource("catalog"),
        decision: "metadata_only",
        grants: ["publish_catalog_metadata"],
        basis: "metadata_permission",
        evidenceId: "proof-meta-fixture",
      },
      {
        id: "right-asset-fixture",
        resourceId: asset,
        resourceVersion: "v1",
        sourceUrl: fixtureSource("attachment"),
        decision: "full_archive",
        grants: ["publish_catalog_metadata", "fetch_and_archive_body", "redistribute_body"],
        basis: "original",
        evidenceId: "proof-asset-fixture",
      },
    ],
    categories: [
      { id: "cat-local-fixture", label: "自编练习", parentId: null },
      { id: "cat-inner-fixture", label: "加法", parentId: "cat-local-fixture" },
    ],
    knowledge_points: [
      {
        id: "kp-local-fixture",
        label: "加法",
        categoryIds: ["cat-inner-fixture"],
      },
    ],
    documents: [
      {
        id: doc,
        title: "独立合成练习",
        sourceUrl: fixtureSource("lesson"),
        rightsId: "right-doc-fixture",
        delivery: "included",
        mediaType: "text/plain",
        blobSha256: h(body),
        categoryIds: ["cat-inner-fixture"],
        assetIds: [asset],
        resourceVersion: "v1",
      },
      {
        id: metadata,
        title: "仅公示目录",
        sourceUrl: fixtureSource("catalog"),
        rightsId: "right-meta-fixture",
        delivery: "metadata_only",
        mediaType: null,
        blobSha256: null,
        categoryIds: [],
        assetIds: [],
        resourceVersion: "v1",
      },
    ],
    assets: [
      {
        id: asset,
        sourceUrl: fixtureSource("attachment"),
        rightsId: "right-asset-fixture",
        delivery: "included",
        mediaType: "text/plain",
        blobSha256: h(b("自编附件")),
        resourceVersion: "v1",
      },
    ],
    questions: [
      {
        id: "q-local-fixture",
        primaryOccurrenceId: "occ-local-fixture",
        knowledgePointIds: ["kp-local-fixture"],
      },
    ],
    occurrences: [
      {
        id: "occ-local-fixture",
        questionId: "q-local-fixture",
        documentId: doc,
        startByte: offset,
        endByte: offset + fragment.length,
        fragmentSha256: h(fragment),
      },
    ],
  };
}
function packageFor(rows: Rows = newRows()) {
  const result = new Map<string, Uint8Array>();
  const metadata: Record<string, { rows: number; sha256: string }> = {};
  for (const t of tables) {
    const raw = b(rows[t].map(r => JSON.stringify(r)).join("\n") + (rows[t].length ? "\n" : ""));
    result.set(`${t}.jsonl`, raw);
    metadata[t] = { rows: rows[t].length, sha256: h(raw) };
  }
  result.set(`blobs/${h(body)}`, body);
  const a = b("自编附件");
  result.set(`blobs/${h(a)}`, a);
  result.set(
    "manifest.json",
    b(
      JSON.stringify({
        schemaVersion: "0.1.0",
        datasetVersion: "synthetic-v1",
        audience: "public",
        tables: metadata,
      })
    )
  );
  return result;
}
function repin(files: Map<string, Uint8Array>) {
  const manifest = JSON.parse(Buffer.from(files.get("manifest.json")!).toString("utf8"));
  return {
    manifestSha256: h(files.get("manifest.json")!),
    datasetVersion: manifest.datasetVersion as string,
    audience: "public" as const,
  };
}
function rewriteTable(files: Map<string, Uint8Array>, name: Table, raw: Uint8Array, num: number) {
  files.set(`${name}.jsonl`, raw);
  const m = JSON.parse(Buffer.from(files.get("manifest.json")!).toString("utf8"));
  m.tables[name] = { rows: num, sha256: h(raw) };
  files.set("manifest.json", b(JSON.stringify(m)));
}
function reject(files: Map<string, Uint8Array>, code?: string) {
  assert.throws(
    () => validateArchiveExchange(files, repin(files)),
    (e: unknown) => e instanceof ArchiveContractError && (!code || e.code === code)
  );
}
function mutate(name: string, change: (r: Rows) => void, code?: string) {
  test(name, () => {
    const r = newRows();
    change(r);
    reject(packageFor(r), code);
  });
}

test("accept genuine original synthetic public fixture with byte-based occurrence, return no content", () => {
  const files = packageFor(),
    result = validateArchiveExchange(files, repin(files));
  assert.deepEqual(result.counts, {
    rights: 3,
    categories: 2,
    knowledge_points: 1,
    documents: 2,
    assets: 1,
    questions: 1,
    occurrences: 1,
    blobs: 2,
  });
  assert.equal(result.documents[0]!.fulltextEligible, true);
  assert.equal(result.documents[1]!.bodyIncluded, false);
  assert.equal(result.documents[1]!.fulltextEligible, false);
  assert.equal(result.occurrences[0]!.startByte, offset);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.documents[0]!.categoryIds), true);
  assert.equal(JSON.stringify(result).includes("求 2 + 3"), false);
  assert.equal("getBody" in result, false);
});

test("same package does not derive the trusted manifest pin; wrong digest/version denied", () => {
  const f = packageFor();
  const pin = repin(f);
  assert.throws(
    () => validateArchiveExchange(f, { ...pin, manifestSha256: "0".repeat(64) }),
    ArchiveContractError
  );
  assert.throws(
    () => validateArchiveExchange(f, { ...pin, datasetVersion: "other" }),
    ArchiveContractError
  );
  assert.throws(
    () => validateArchiveExchange(f, { ...pin, audience: "private" } as never),
    ArchiveContractError
  );
});
test("deny private audience and incompatible version even when rehashed", () => {
  for (const field of ["audience", "schemaVersion"]) {
    const f = packageFor(),
      m = JSON.parse(Buffer.from(f.get("manifest.json")!).toString());
    m[field] = field === "audience" ? "private" : "0.2.0";
    f.set("manifest.json", b(JSON.stringify(m)));
    reject(f);
  }
});
test("reject lexical duplicates, escaped member aliases, float/exponent, unsafe integers and invalid utf8", () => {
  const build = () => {
    const f = packageFor();
    return [f, Buffer.from(f.get("occurrences.jsonl")!).toString()] as const;
  };
  for (const rawChange of [
    (s: string) => s.replace('"startByte":', '"startByte":0,"startByte":'),
    (s: string) => s.replace('"startByte":', '"startByte":0,"start\\u0042yte":'),
    (s: string) => s.replace(/"startByte":\d+/u, '"startByte":1.0'),
    (s: string) => s.replace(/"startByte":\d+/u, '"startByte":1e0'),
    (s: string) => s.replace(/"startByte":\d+/u, '"startByte":9007199254740992'),
    (s: string) => s.replace(/"startByte":\d+/u, '"startByte":NaN'),
    (s: string) => "\ufeff" + s,
  ]) {
    const [f, s] = build();
    rewriteTable(f, "occurrences", b(rawChange(s)), 1);
    reject(f);
  }
  const [f, s] = build();
  const invalid = Buffer.concat([b(s.slice(0, -2)), Buffer.from([0xff]), b("}\n")]);
  rewriteTable(f, "occurrences", invalid, 1);
  reject(f, "invalid-utf8");
});
test("reject digest mismatch, missing file, unlisted file and empty JSONL line", () => {
  const f = packageFor();
  f.set("questions.jsonl", b("{}\n"));
  reject(f, "table-hash");
  const g = packageFor();
  g.delete("assets.jsonl");
  reject(g, "missing-file");
  const j = packageFor();
  j.set("unrecognized.txt", b("synthetic"));
  reject(j, "filename");
  const k = packageFor();
  rewriteTable(k, "categories", b(Buffer.from(k.get("categories.jsonl")!).toString() + "\n"), 3);
  reject(k, "jsonl-row");
});
mutate(
  "duplicate ID after rehash",
  r => r.categories.push({ ...r.categories[0]! }),
  "duplicate-id"
);
mutate(
  "missing field",
  r => {
    delete r.documents[0]!.resourceVersion;
  },
  "shape-documents"
);
mutate(
  "snake_case cannot substitute a wire field",
  r => {
    const d = r.documents[0]!;
    d.rights_id = d.rightsId;
    delete d.rightsId;
  },
  "shape-documents"
);
mutate(
  "reject unknown additional fields",
  r => {
    r.documents[0]!.body = "untrusted marker";
  },
  "shape-documents"
);
mutate(
  "reject duplicate ID in an array",
  r => {
    r.documents[0]!.categoryIds = ["cat-inner-fixture", "cat-inner-fixture"];
  },
  "shape-documents"
);
mutate(
  "dangling category",
  r => {
    r.categories[1]!.parentId = "cat-missing";
  },
  "dangling-reference"
);
mutate(
  "category cycle",
  r => {
    r.categories[0]!.parentId = "cat-inner-fixture";
  },
  "category-cycle"
);
mutate(
  "dangling knowledge point",
  r => {
    r.questions[0]!.knowledgePointIds = ["kp-unknown"];
  },
  "dangling-reference"
);
mutate(
  "dangling asset",
  r => {
    r.documents[0]!.assetIds = ["asset-missing"];
  },
  "dangling-reference"
);
mutate(
  "rights bound to actual resource version",
  r => {
    r.rights[0]!.resourceVersion = "v2";
  },
  "rights-scope"
);
mutate(
  "rights must not inherit parent grant",
  r => {
    r.rights[2]!.decision = "metadata_only";
    r.rights[2]!.grants = ["publish_catalog_metadata"];
  },
  "rights-delivery"
);
mutate(
  "catalog permission is required",
  r => {
    r.rights[0]!.grants = allGrants.filter(x => x !== "publish_catalog_metadata");
  },
  "catalog-grant"
);
mutate(
  "full archive requires actual basis",
  r => {
    r.rights[0]!.basis = "unknown";
  },
  "archive-grant"
);
mutate(
  "grant evidence required",
  r => {
    r.rights[0]!.evidenceId = null;
  },
  "grant-evidence"
);
mutate(
  "fulltext index grant requires parse",
  r => {
    r.rights[0]!.grants = allGrants.filter(x => x !== "parse_body");
  },
  "index-grant"
);
mutate(
  "public included body requires redistribution",
  r => {
    r.rights[0]!.grants = ["publish_catalog_metadata", "fetch_and_archive_body", "parse_body"];
  },
  "included-body"
);
mutate(
  "no occurrence derives from a no-index document",
  r => {
    r.rights[0]!.grants = allGrants.filter(x => x !== "publish_fulltext_index");
  },
  "occurrence-grant"
);
mutate(
  "omitted body cannot reveal a blob pointer",
  r => {
    r.documents[1]!.blobSha256 = h(body);
  },
  "omitted-body"
);
mutate(
  "omitted body cannot reveal MIME or category",
  r => {
    r.documents[1]!.mediaType = "text/plain";
  },
  "omitted-body"
);
mutate(
  "omitted body cannot reveal category despite approved catalog",
  r => {
    r.documents[1]!.categoryIds = ["cat-inner-fixture"];
  },
  "omitted-body"
);
mutate(
  "unreferenced rights cannot leak metadata",
  r => {
    r.rights.push({
      ...r.rights[1]!,
      id: "right-orphan",
      resourceId: "doc-orphan",
    });
  },
  "unused-rights"
);
mutate(
  "primary occurrence belongs to the same question",
  r => {
    r.questions.push({
      id: "q-another",
      primaryOccurrenceId: "occ-local-fixture",
      knowledgePointIds: [],
    });
  },
  "primary-occurrence-owner"
);
mutate(
  "invalid empty byte span",
  r => {
    r.occurrences[0]!.endByte = offset;
  },
  "byte-span"
);
mutate(
  "digest of a fragment is checked",
  r => {
    r.occurrences[0]!.fragmentSha256 = "f".repeat(64);
  },
  "fragment-hash"
);
mutate(
  "raw byte span that splits a multibyte character fails even after rehash",
  r => {
    r.occurrences[0]!.startByte = offset + 1;
    r.occurrences[0]!.fragmentSha256 = h(body.subarray(offset + 1, offset + fragment.length));
  },
  "invalid-utf8"
);
test("blob checksum and orphaned bytes rejected", () => {
  const f = packageFor();
  f.set(`blobs/${h(body)}`, b("changed"));
  reject(f, "blob-hash");
  const k = packageFor(),
    x = b("unreferenced synthetic");
  k.set(`blobs/${h(x)}`, x);
  reject(k, "unlisted-file");
});
test("URL canonical dialect rejects query, credential, fragment, escaped delimiters and path re-interpretation", () => {
  for (const u of [
    "https://fictional-study.example.invalid/a?synthetic=1",
    "https://fictional-study.example.invalid/a#x",
    "https://synthetic@fictional-study.example.invalid/a",
    "https://fictional-study.example.invalid/%2F",
    "https://fictional-study.example.invalid/%2520",
    "https://fictional-study.example.invalid/%EF%BC%8F",
    "https://fictional-study.example.invalid/a/../b",
    "https://fictional-study.example.invalid:0443/a",
    "https://Fictional-study.example.invalid/a",
  ]) {
    const r = newRows();
    r.documents[0]!.sourceUrl = u;
    r.rights[0]!.sourceUrl = u;
    reject(packageFor(r));
  }
});
test("canonical percent-encoded UTF8 path and %20 are supported without fetching", () => {
  const r = newRows(),
    u = "https://fictional-study.example.invalid/%E5%90%88%20%E6%88%90";
  r.documents[0]!.sourceUrl = u;
  r.rights[0]!.sourceUrl = u;
  const f = packageFor(r);
  assert.equal(validateArchiveExchange(f, repin(f)).documents[0]!.sourceUrl, u);
});

test("reuse exact occurrence hash and text checks but never reuse an asserted digest or missing UTF-8 proof", () => {
  const rows = newRows();
  rows.occurrences.push({ ...rows.occurrences[0]!, id: "occ-repeat-fixture" });
  rows.occurrences.push({ ...rows.occurrences[0]!, id: "occ-repeat-again-fixture" });
  const f = packageFor(rows);
  // Exactly one hash and one UTF-8 check fit. Repeating either would exceed this tiny cap.
  const options = { maxOccurrenceSpanWorkBytes: 2 * fragment.length };
  assert.equal(validateArchiveExchange(f, repin(f), options).counts.occurrences, 3);
  rows.occurrences[1]!.fragmentSha256 = "0".repeat(64);
  const mismatched = packageFor(rows);
  assert.throws(
    () => validateArchiveExchange(mismatched, repin(mismatched), options),
    (e: unknown) => e instanceof ArchiveContractError && e.code === "fragment-hash"
  );

  // The same verified blob is used by two independently granted resources.
  // The first binary span starts inside a UTF-8 code point; the second
  // text resource must still run its own UTF-8 proof after digest reuse.
  const mixed = newRows();
  const binaryUrl = fixtureSource("binary");
  mixed.documents.push({
    ...mixed.documents[0]!,
    id: "doc-binary-fixture",
    sourceUrl: binaryUrl,
    rightsId: "right-binary-fixture",
    mediaType: "application/octet-stream",
  });
  mixed.rights.push({
    ...mixed.rights[0]!,
    id: "right-binary-fixture",
    resourceId: "doc-binary-fixture",
    sourceUrl: binaryUrl,
  });
  const invalidSpan = {
    startByte: offset + 1,
    fragmentSha256: h(body.subarray(offset + 1, offset + fragment.length)),
  };
  Object.assign(mixed.occurrences[0]!, invalidSpan, { documentId: "doc-binary-fixture" });
  mixed.occurrences.push({
    ...mixed.occurrences[0]!,
    id: "occ-text-fixture",
    documentId: "doc-local-fixture",
  });
  const file = packageFor(mixed);
  assert.throws(
    () => validateArchiveExchange(file, repin(file), options),
    (e: unknown) => e instanceof ArchiveContractError && e.code === "invalid-utf8"
  );
  // Digest reuse also cannot supply another resource's missing index grant.
  mixed.rights[0]!.grants = allGrants.filter(x => x !== "publish_fulltext_index");
  const noIndex = packageFor(mixed);
  assert.throws(
    () => validateArchiveExchange(noIndex, repin(noIndex), options),
    (e: unknown) => e instanceof ArchiveContractError && e.code === "occurrence-grant"
  );
});

test("charge all distinct span hash and UTF-8 work, refusing overflow and only allowing a tighter cap", () => {
  const rows = newRows();
  const other = b("2 + 3");
  const start = body.indexOf(other);
  rows.occurrences.push({
    ...rows.occurrences[0]!,
    id: "occ-subspan-fixture",
    startByte: start,
    endByte: start + other.length,
    fragmentSha256: h(other),
  });
  const f = packageFor(rows);
  const exact = 2 * (fragment.length + other.length);
  assert.equal(
    validateArchiveExchange(f, repin(f), { maxOccurrenceSpanWorkBytes: exact }).counts.occurrences,
    2
  );
  for (const tooSmall of [0, exact - 1]) {
    assert.throws(
      () => validateArchiveExchange(f, repin(f), { maxOccurrenceSpanWorkBytes: tooSmall }),
      (e: unknown) => e instanceof ArchiveContractError && e.code === "span-work-limit"
    );
  }
  for (const invalid of [-1, 0.5, NaN, Infinity, 256 * 1024 ** 2 + 1, null, "0", true]) {
    assert.throws(
      () => validateArchiveExchange(f, repin(f), { maxOccurrenceSpanWorkBytes: invalid as number }),
      (e: unknown) => e instanceof ArchiveContractError && e.code === "span-work-limit-config"
    );
  }
});

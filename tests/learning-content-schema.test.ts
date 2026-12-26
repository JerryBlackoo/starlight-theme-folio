import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { z } from "astro/zod";
import { docsSchema } from "@astrojs/starlight/schema";
import { folioSchema } from "starlight-theme-folio/schema";
import {
  learningDocsSchema,
  projectArchiveDocumentMetadata,
} from "../src/lib/learning-content-schema.ts";

const imageFormats: [
  z.ZodLiteral<"png">,
  z.ZodLiteral<"jpg">,
  z.ZodLiteral<"jpeg">,
  z.ZodLiteral<"tiff">,
  z.ZodLiteral<"webp">,
  z.ZodLiteral<"gif">,
  z.ZodLiteral<"svg">,
  z.ZodLiteral<"avif">,
  z.ZodLiteral<"apng">,
] = [
  z.literal("png"),
  z.literal("jpg"),
  z.literal("jpeg"),
  z.literal("tiff"),
  z.literal("webp"),
  z.literal("gif"),
  z.literal("svg"),
  z.literal("avif"),
  z.literal("apng"),
];
const context = {
  image: () =>
    z.object({
      src: z.string(),
      width: z.number(),
      height: z.number(),
      format: z.union(imageFormats),
    }),
};
const schema = learningDocsSchema(context);
const previous = docsSchema({ extend: folioSchema })(context);
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const bytes = (value: unknown) => Buffer.from(JSON.stringify(value));
const body = Buffer.from("Original fixture: calculate 4 + 2.\n");
const url = "https://learning-fixture.example.invalid/lesson/";
const fields = {
  sourceId: "doc-fixture",
  sourceUrl: url,
  datasetVersion: "fixture-v1",
  categoryPath: [["cat-root", "cat-leaf"]],
  questionCount: 1,
  pagefind: false,
};

function fixture(
  options: {
    searchable?: boolean;
    included?: boolean;
    extraOccurrence?: boolean;
    multiCategory?: boolean;
  } = {}
) {
  const {
    searchable = true,
    included = true,
    extraOccurrence = false,
    multiCategory = false,
  } = options;
  const grants = included
    ? [
        "publish_catalog_metadata",
        "fetch_and_archive_body",
        "redistribute_body",
        ...(searchable ? ["parse_body", "publish_fulltext_index"] : []),
      ]
    : ["publish_catalog_metadata"];
  const occurrence = {
    id: "occ-fixture",
    questionId: "q-fixture",
    documentId: "doc-fixture",
    startByte: 0,
    endByte: body.length,
    fragmentSha256: hash(body),
  };
  const tables: Record<string, unknown[]> = {
    rights: [
      {
        id: "right-fixture",
        resourceId: "doc-fixture",
        resourceVersion: "v1",
        sourceUrl: url,
        decision: included ? "full_archive" : "metadata_only",
        grants,
        basis: included ? "original" : "metadata_permission",
        evidenceId: "proof-fixture",
      },
    ],
    categories: [
      { id: "cat-root", label: "Original samples", parentId: null },
      { id: "cat-leaf", label: "Addition", parentId: "cat-root" },
      ...(multiCategory ? [{ id: "cat-second", label: "Review", parentId: null }] : []),
    ],
    knowledge_points: [],
    documents: [
      {
        id: "doc-fixture",
        title: null,
        sourceUrl: url,
        rightsId: "right-fixture",
        resourceVersion: "v1",
        delivery: included ? "included" : "metadata_only",
        mediaType: included ? "text/plain" : null,
        blobSha256: included ? hash(body) : null,
        categoryIds: included ? ["cat-leaf", ...(multiCategory ? ["cat-second"] : [])] : [],
        assetIds: [],
      },
    ],
    assets: [],
    questions:
      included && searchable
        ? [{ id: "q-fixture", primaryOccurrenceId: "occ-fixture", knowledgePointIds: [] }]
        : [],
    occurrences:
      included && searchable
        ? [occurrence, ...(extraOccurrence ? [{ ...occurrence, id: "occ-second" }] : [])]
        : [],
  };
  const files = new Map<string, Uint8Array>();
  const manifestTables: Record<string, { rows: number; sha256: string }> = {};
  for (const [name, rows] of Object.entries(tables)) {
    const raw = Buffer.from(rows.map(row => JSON.stringify(row) + "\n").join(""));
    files.set(`${name}.jsonl`, raw);
    manifestTables[name] = { rows: rows.length, sha256: hash(raw) };
  }
  if (included) files.set(`blobs/${hash(body)}`, body);
  files.set(
    "manifest.json",
    bytes({
      schemaVersion: "0.1.0",
      datasetVersion: "fixture-v1",
      audience: "public",
      tables: manifestTables,
    })
  );
  return {
    files,
    pin: {
      manifestSha256: hash(files.get("manifest.json")!),
      datasetVersion: "fixture-v1",
      audience: "public" as const,
    },
  };
}

test("existing Starlight and Folio fields retain their previous values and defaults", () => {
  for (const input of [
    { title: "Local original" },
    {
      title: "Original reading",
      description: "Arithmetic practice.",
      author: "Fixture Author",
      pubDatetime: "2026-01-01",
      modDatetime: null,
      featured: true,
      tags: ["arithmetic"],
      printable: true,
      watermark: false,
      copyable: false,
      unlisted: true,
      foldQuestionHeadings: true,
      tocCompact: [2, 3],
      sidebar: { order: 2, label: "Reading", hidden: true },
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      pagefind: false,
      draft: true,
      head: [{ tag: "meta", attrs: { name: "robots", content: "noindex" } }],
      prev: false,
      next: false,
    },
    {
      title: "Original image",
      ogImage: "local-original.png",
      cover: "local-cover.png",
      copyable: "existing fallback",
      tocCompact: "existing fallback",
    },
  ])
    assert.deepEqual(schema.parse(input), previous.parse(input));
  assert.equal(schema.parse({ title: "Original" }).pagefind, true);
  assert.equal("sourceId" in schema.parse({ title: "Original" }), false);
});

test("complete imported fields survive without normalizing their source URL", () => {
  const input = { title: "Original fixture", ...fields };
  const actual = schema.parse(input);
  for (const key of Object.keys(fields) as (keyof typeof fields)[])
    assert.deepEqual(actual[key], fields[key]);
  assert.equal(actual.sourceUrl, url);
});

test("an absent count remains unknown, not an invented zero", () => {
  assert.equal(
    schema.parse({ title: "Original", ...fields, questionCount: null }).questionCount,
    null
  );
});

test("partial metadata and implicit or enabled imported search are rejected", () => {
  for (const key of ["sourceId", "sourceUrl", "datasetVersion", "categoryPath", "questionCount"]) {
    const input: Record<string, unknown> = { title: "Original", ...fields };
    delete input[key];
    assert.equal(schema.safeParse(input).success, false, key);
  }
  const withoutSearch: Record<string, unknown> = { title: "Original", ...fields };
  delete withoutSearch.pagefind;
  assert.equal(schema.safeParse(withoutSearch).success, false);
  assert.equal(schema.safeParse({ title: "Original", ...fields, pagefind: true }).success, false);
});

test("invalid field values and ambiguous category paths are rejected", () => {
  for (const change of [
    { sourceId: "arbitrary-id" },
    { datasetVersion: "bad version" },
    { sourceUrl: "http://learning-fixture.example.invalid/" },
    { sourceUrl: "https://user:pass@learning-fixture.example.invalid/" },
    { sourceUrl: url + "?access=example" },
    { sourceUrl: url + "#fragment" },
    { questionCount: -1 },
    { questionCount: 0.1 },
    { questionCount: Number.MAX_SAFE_INTEGER + 1 },
    { questionCount: "1" },
    { categoryPath: [["cat-root", "cat-root"]] },
    { categoryPath: [["cat-root"], ["cat-root"]] },
    { categoryPath: [["not-a-category"]] },
    { categoryPath: [[]] },
  ])
    assert.equal(
      schema.safeParse({ title: "Original", ...fields, ...change }).success,
      false,
      JSON.stringify(change)
    );
});

test("the unchanged F005 gate precedes metadata projection and no body is returned", () => {
  const { files, pin } = fixture();
  const projected = projectArchiveDocumentMetadata(files, pin, "doc-fixture");
  assert.deepEqual(projected, fields);
  assert.equal(Object.isFrozen(projected), true);
  assert.equal(Object.isFrozen(projected.categoryPath), true);
  assert.equal(Object.isFrozen(projected.categoryPath[0]), true);
  assert.equal(JSON.stringify(projected).includes(body.toString()), false);
  assert.equal(schema.parse({ title: "Original", ...projected }).questionCount, 1);
  assert.equal("author" in projected, false);
  assert.equal("title" in projected, false);
});

test("all category memberships survive and repeated occurrences count once", () => {
  const { files, pin } = fixture({ multiCategory: true, extraOccurrence: true });
  const projected = projectArchiveDocumentMetadata(files, pin, "doc-fixture");
  assert.deepEqual(projected.categoryPath, [["cat-root", "cat-leaf"], ["cat-second"]]);
  assert.equal(projected.questionCount, 1);
});

test("unindexed content has an unknown count and remains excluded from Pagefind", () => {
  const { files, pin } = fixture({ searchable: false });
  const projected = projectArchiveDocumentMetadata(files, pin, "doc-fixture");
  assert.equal(projected.questionCount, null);
  assert.equal(projected.pagefind, false);
});

test("metadata-only and absent documents cannot be projected as imported content", () => {
  const { files, pin } = fixture({ included: false });
  assert.throws(
    () => projectArchiveDocumentMetadata(files, pin, "doc-fixture"),
    /metadata-document-not-included/u
  );
  assert.throws(
    () => projectArchiveDocumentMetadata(files, pin, "doc-missing"),
    /metadata-document-not-included/u
  );
});

test("trusted pins, public audience and package bytes cannot be bypassed", () => {
  const { files, pin } = fixture();
  assert.throws(() =>
    projectArchiveDocumentMetadata(files, { ...pin, manifestSha256: "0".repeat(64) }, "doc-fixture")
  );
  assert.throws(() =>
    projectArchiveDocumentMetadata(
      files,
      { ...pin, datasetVersion: "another-version" },
      "doc-fixture"
    )
  );
  const damaged = new Map(files);
  damaged.set(`blobs/${hash(body)}`, Buffer.from("changed"));
  assert.throws(() => projectArchiveDocumentMetadata(damaged, pin, "doc-fixture"));
  const privateFiles = new Map(files);
  const privateManifest = {
    ...JSON.parse(Buffer.from(files.get("manifest.json")!).toString()),
    audience: "private",
  };
  privateFiles.set("manifest.json", bytes(privateManifest));
  assert.throws(() =>
    projectArchiveDocumentMetadata(
      privateFiles,
      { ...pin, manifestSha256: hash(privateFiles.get("manifest.json")!) },
      "doc-fixture"
    )
  );
});

test("empty registered question tables have a known zero without claiming a document total", () => {
  const { files, pin } = fixture();
  const manifest = JSON.parse(Buffer.from(files.get("manifest.json")!).toString());
  for (const name of ["questions", "occurrences"]) {
    files.set(`${name}.jsonl`, Buffer.alloc(0));
    manifest.tables[name] = { rows: 0, sha256: hash(Buffer.alloc(0)) };
  }
  files.set("manifest.json", bytes(manifest));
  const projected = projectArchiveDocumentMetadata(
    files,
    { ...pin, manifestSha256: hash(files.get("manifest.json")!) },
    "doc-fixture"
  );
  assert.equal(projected.questionCount, 0);
  assert.equal(projected.pagefind, false);
});

test("category limits accept 64 complete paths or levels and reject 65 without truncation", () => {
  for (const mode of ["depth", "memberships"]) {
    for (const count of [64, 65]) {
      const { files, pin } = fixture();
      const manifest = JSON.parse(Buffer.from(files.get("manifest.json")!).toString());
      const categories = Array.from({ length: count }, (_, index) => ({
        id: `cat-level-${index}`,
        label: `Original level ${index}`,
        parentId: mode === "depth" && index > 0 ? `cat-level-${index - 1}` : null,
      }));
      const doc = JSON.parse(Buffer.from(files.get("documents.jsonl")!).toString());
      doc.categoryIds =
        mode === "depth" ? [`cat-level-${count - 1}`] : categories.map(row => row.id);
      for (const [name, rows] of [
        ["categories", categories],
        ["documents", [doc]],
      ] as const) {
        const raw = Buffer.from(rows.map(row => JSON.stringify(row) + "\n").join(""));
        files.set(`${name}.jsonl`, raw);
        manifest.tables[name] = { rows: rows.length, sha256: hash(raw) };
      }
      files.set("manifest.json", bytes(manifest));
      const project = () =>
        projectArchiveDocumentMetadata(
          files,
          { ...pin, manifestSha256: hash(files.get("manifest.json")!) },
          "doc-fixture"
        );
      if (count === 65) assert.throws(project, /metadata-category-limit/u, mode);
      else {
        const result = project();
        assert.equal(
          mode === "depth" ? result.categoryPath[0].length : result.categoryPath.length,
          64
        );
        assert.equal(schema.safeParse({ title: "Original", ...result }).success, true);
      }
    }
  }
});

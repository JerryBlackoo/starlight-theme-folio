import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { auditArchivePngAssets } from "../src/lib/archive-adapter.ts";
import { auditArchiveLinks, auditArchiveMarkdown } from "../src/lib/archive-link-audit.ts";
import { scanArchiveMarkdown } from "../src/lib/archive-markdown-references.ts";

const host = "https://audit.example.invalid";
const original = Buffer.from("Original synthetic body. One exercise.\n");
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>');
const audio = Buffer.from("Synthetic bytes standing in for an audio MIME declaration.");
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function fixture({
  assetCatalogPath = "/media/notes.txt",
  unauthorized = false,
  invalidAssetHost = false,
  entryMarkdown,
  grantEntryParse = true,
  pngAssets = [],
}: {
  assetCatalogPath?: string;
  unauthorized?: boolean;
  invalidAssetHost?: boolean;
  entryMarkdown?: Uint8Array;
  grantEntryParse?: boolean;
  pngAssets?: readonly { id: string; bytes: Uint8Array; parse: boolean }[];
} = {}) {
  const objects = [
    {
      id: "doc-entry",
      path: "/posts/entry/",
      bytes: entryMarkdown ?? original,
      type: entryMarkdown ? "text/markdown" : "text/plain",
    },
    { id: "doc-lesson", path: "/posts/lesson/", bytes: original, type: "text/plain" },
    { id: "doc-omitted", path: "/posts/catalog-only/", bytes: null, type: null },
    { id: "asset-graphic", path: "/media/outline.svg", bytes: svg, type: "image/svg+xml" },
    { id: "asset-recording", path: "/media/clip.mp3", bytes: audio, type: "audio/mpeg" },
    { id: "asset-omitted", path: "/media/absent.png", bytes: null, type: null },
    {
      id: "asset-unlinked",
      path: assetCatalogPath,
      bytes: original,
      type: "text/plain",
    },
  ];
  const pngParsers = new Set(pngAssets.filter(asset => asset.parse).map(asset => asset.id));
  const files = new Map<string, Uint8Array>();
  const resources = [
    ...objects,
    ...pngAssets.map(asset => ({
      id: asset.id,
      bytes: asset.bytes,
      type: "image/png",
      path: "/media/" + asset.id + ".png",
    })),
  ].map(item => {
    const sourceUrl =
      (invalidAssetHost && item.id === "asset-graphic" ? "https://127.1" : host) + item.path;
    const rightsId = "right-" + item.id;
    const blobSha256 = item.bytes ? hash(item.bytes) : null;
    if (item.bytes) files.set("blobs/" + blobSha256, item.bytes);
    return {
      id: item.id,
      sourceUrl,
      rightsId,
      resourceVersion: "v1",
      delivery: item.bytes ? "included" : "metadata_only",
      mediaType: item.type,
      blobSha256,
    };
  });
  const tables = {
    rights: resources.map(row => ({
      id: row.rightsId,
      resourceId: row.id,
      resourceVersion: "v1",
      sourceUrl: row.sourceUrl,
      decision: row.delivery === "included" ? "full_archive" : "metadata_only",
      basis: row.delivery === "included" ? "original" : "metadata_permission",
      grants: [
        "publish_catalog_metadata",
        ...(row.delivery === "included" ? ["fetch_and_archive_body"] : []),
        ...(row.delivery === "included" && !(unauthorized && row.id === "asset-graphic")
          ? ["redistribute_body"]
          : []),
        ...(row.id === "doc-lesson" ? ["parse_body", "publish_fulltext_index"] : []),
        ...(row.id === "doc-entry" && entryMarkdown && grantEntryParse ? ["parse_body"] : []),
        ...(pngParsers.has(row.id) ? ["parse_body"] : []),
      ],
      evidenceId: "proof-audit-fixture",
    })),
    documents: resources
      .filter(row => row.id.startsWith("doc-"))
      .map(row => ({
        ...row,
        title: null,
        categoryIds: [],
        assetIds:
          row.id === "doc-entry" ? ["asset-graphic", "asset-recording", "asset-omitted"] : [],
      })),
    assets: resources.filter(row => row.id.startsWith("asset-")),
    categories: [],
    knowledge_points: [],
    occurrences: [
      {
        id: "occ-audit",
        documentId: "doc-lesson",
        questionId: "q-audit",
        startByte: 0,
        endByte: original.length,
        fragmentSha256: hash(original),
      },
    ],
    questions: [{ id: "q-audit", primaryOccurrenceId: "occ-audit", knowledgePointIds: [] }],
  };
  const manifestTables = Object.fromEntries(
    Object.entries(tables).map(([name, records]) => {
      const raw = Buffer.from(records.map(row => JSON.stringify(row) + "\n").join(""));
      files.set(name + ".jsonl", raw);
      return [name, { rows: records.length, sha256: hash(raw) }];
    })
  );
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: "0.1.0",
      datasetVersion: "audit-v1",
      audience: "public",
      tables: manifestTables,
    })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: {
      manifestSha256: hash(manifest),
      datasetVersion: "audit-v1",
      audience: "public" as const,
    },
  };
}
const ref = (href: string, documentId = "doc-entry") => ({ documentId, href });

test("audits every asset, including unreferenced and catalog-only records, without publishing bytes", () => {
  const { files, pin } = fixture();
  const result = auditArchiveLinks(files, pin, [
    ref("/media/outline.svg"),
    ref("/media/clip.mp3"),
    ref("/media/absent.png"),
  ]);
  assert.equal(result.manifestSha256, pin.manifestSha256);
  assert.deepEqual(
    result.links.map(x => x.state),
    ["svg-sanitization-pending", "media-validation-pending", "omitted"]
  );
  assert.equal(result.assets.length, 4);
  assert.ok(result.assets.every(row => row.localUrl === null));
  assert.deepEqual(
    result.assets.find(x => x.assetId === "asset-graphic"),
    {
      assetId: "asset-graphic",
      resourceVersion: "v1",
      originalUrl: host + "/media/outline.svg",
      sourceUrlStatus: "indexed",
      localUrl: null,
      blobSha256: hash(svg),
      mediaType: "image/svg+xml",
      delivery: "included",
      state: "svg-sanitization-pending",
    }
  );
  assert.equal(result.assets.find(x => x.assetId === "asset-omitted")!.blobSha256, null);
  assert.equal(result.assets.find(x => x.assetId === "asset-unlinked")!.blobSha256, hash(original));
  assert.ok(!JSON.stringify(result).includes("Original synthetic body"));
  assert.ok(!JSON.stringify(result).includes("<svg"));
});

test("resolves only granted planned routes and known anchors", () => {
  const { files, pin } = fixture();
  const report = auditArchiveLinks(files, pin, [
    ref("../lesson/#question-q-audit"),
    ref(host + "/posts/lesson/"),
    ref("#question-q-audit", "doc-lesson"),
    ref("../lesson/#unknown"),
    ref("../catalog-only/"),
    ref("../lesson", "doc-omitted"),
    ref("../lesson", "noncatalog-id"),
    ref("../lesson?feature=private"),
    ref("../lesson?"),
    ref("../missing"),
    ref("https://unknown.example.invalid/marker"),
  ]);
  assert.deepEqual(
    report.links.slice(0, 3).map(x => ("plannedUrl" in x ? x.plannedUrl : null)),
    [
      "/archive-content/posts/lesson/#question-q-audit",
      "/archive-content/posts/lesson/",
      "/archive-content/posts/lesson/#question-q-audit",
    ]
  );
  assert.deepEqual(
    report.links.slice(3).map(x => x.state),
    [
      "fragment-review",
      "target-not-included",
      "source-not-included",
      "source-not-included",
      "query-review",
      "query-review",
      "missing",
      "external-review",
    ]
  );
  for (const secret of ["feature=private", "noncatalog-id", "unknown.example.invalid"]) {
    assert.ok(!JSON.stringify(report).includes(secret));
  }
});

test("refuses ambiguous source locators across document and asset identities", () => {
  const { files, pin } = fixture({ assetCatalogPath: "/posts/lesson/" });
  const result = auditArchiveLinks(files, pin, [ref("../lesson/#question-q-audit")]);
  assert.equal(result.links[0]!.state, "ambiguous");
  assert.ok(!("plannedUrl" in result.links[0]!));
  const noReferences = auditArchiveLinks(files, pin, []);
  assert.equal(
    noReferences.assets.find(row => row.assetId === "asset-unlinked")!.sourceUrlStatus,
    "ambiguous"
  );
  assert.deepEqual(noReferences.links, []);
});

test("holds malformed and non-HTTPS links without copying submitted values", () => {
  const { files, pin } = fixture();
  const cases = [
    "mailto:user@example.invalid",
    "http://audit.example.invalid/posts/lesson/",
    "//audit.example.invalid/posts/lesson/",
    "https:///audit.example.invalid/posts/lesson/",
    "https://@audit.example.invalid/posts/lesson/",
    "https://audit%2eexample.invalid/posts/lesson/",
    "https://127.1/posts/lesson/",
    "https://audit.example.invalid:0443/posts/lesson/",
    "/posts/%2e%2e/route",
    "/posts/lesson%2fanything",
    "/posts/lesson%zz",
    "/posts/lesson\u200b",
    " /posts/lesson",
  ];
  const result = auditArchiveLinks(
    files,
    pin,
    cases.map(href => ref(href))
  );
  assert.deepEqual(
    result.links.map(x => x.state),
    cases.map(() => "malformed-reference")
  );
  assert.ok(!JSON.stringify(result).includes("mailto:"));
});

test("separates source path spellings and holds fragment-qualified assets", () => {
  const { files, pin } = fixture({ assetCatalogPath: "/posts/lesson" });
  const report = auditArchiveLinks(files, pin, [
    ref("../lesson/#question-q-audit"),
    ref("../lesson"),
    ref("/media/outline.svg/"),
    ref("/media/outline.svg#unverified-view"),
    ref("/media/outline.svg#"),
    ref("/media/outline.svg"),
  ]);
  assert.deepEqual(
    report.links.map(row => row.state),
    [
      "planned-document",
      "media-validation-pending",
      "missing",
      "fragment-review",
      "fragment-review",
      "svg-sanitization-pending",
    ]
  );
  assert.equal(
    report.assets.find(row => row.assetId === "asset-unlinked")!.sourceUrlStatus,
    "indexed"
  );
  assert.ok(!JSON.stringify(report).includes("unverified-view"));
});

test("keeps an unindexable asset locator and sparse source evidence in the audit", () => {
  const { files, pin } = fixture({ invalidAssetHost: true });
  const references = [ref("/media/outline.svg")];
  references.length = 2;
  const result = auditArchiveLinks(files, pin, references);
  assert.equal(
    result.assets.find(row => row.assetId === "asset-graphic")!.sourceUrlStatus,
    "locator-review"
  );
  assert.deepEqual(
    result.links.map(row => row.state),
    ["missing", "source-not-included"]
  );
});

test("requires a trusted exact public package and verified resource grants", () => {
  const { files, pin } = fixture();
  assert.throws(
    () => auditArchiveLinks(files, { ...pin, manifestSha256: "0".repeat(64) }, []),
    /manifest-pin/u
  );
  const bad = fixture({ unauthorized: true });
  assert.throws(() => auditArchiveLinks(bad.files, bad.pin, []), /included-body/u);
  const edited = new Map(files);
  edited.set("blobs/" + hash(svg), Buffer.from("changed"));
  assert.throws(() => auditArchiveLinks(edited, pin, []), /blob-hash/u);
});

test("audits standard Markdown links and images from a permitted public body", () => {
  const entryMarkdown = Buffer.from(
    [
      "",
      " ",
      "---",
      "marker: '[frontmatter-name](/frontmatter-private-marker)'",
      "---",
      "[lesson](../lesson/#question-q-audit)",
      "![diagram][Outline]",
      "<https://external.example.invalid/private-marker>",
      "[held query][With Query]",
      "",
      "[Outline]: /media/outline.svg",
      "[outline]: /media/wrong-duplicate.svg",
      "[With Query]: ../lesson/?unpublished-query=1",
      "",
      "`[inline code](/inline-private-marker)`",
      "",
      "```md",
      "[fenced code](/fenced-private-marker)",
      "```",
      "",
      '<img src="/raw-html-private-marker">',
    ].join("\n")
  );
  const { files, pin } = fixture({ entryMarkdown });
  const report = auditArchiveMarkdown(files, pin);
  assert.equal(report.manifestSha256, pin.manifestSha256);
  assert.deepEqual(
    report.markdown.map(({ documentId, state, referenceCount, rawHtmlNodes }) => [
      documentId,
      state,
      referenceCount,
      rawHtmlNodes,
    ]),
    [
      ["doc-entry", "scanned", 4, 1],
      ["doc-lesson", "unsupported-media", 0, 0],
      ["doc-omitted", "omitted", 0, 0],
    ]
  );
  assert.deepEqual(
    report.links.map(({ kind, state }) => [kind, state]),
    [
      ["link", "planned-document"],
      ["image", "svg-sanitization-pending"],
      ["link", "external-review"],
      ["link", "query-review"],
    ]
  );
  assert.deepEqual(report.links[0], {
    documentId: "doc-entry",
    referenceIndex: 0,
    kind: "link",
    state: "planned-document",
    plannedUrl: "/archive-content/posts/lesson/#question-q-audit",
  });
  for (const secret of [
    "private-marker",
    "unpublished-query",
    "wrong-duplicate",
    "frontmatter-name",
  ]) {
    assert.ok(!JSON.stringify(report).includes(secret));
  }
});

test("does not scan included Markdown lacking the document's own parse grant", () => {
  const entryMarkdown = Buffer.from("[known but withheld](/media/outline.svg)");
  const { files, pin } = fixture({ entryMarkdown, grantEntryParse: false });
  const report = auditArchiveMarkdown(files, pin);
  assert.deepEqual(report.markdown[0], {
    documentId: "doc-entry",
    state: "no-parse-grant",
    rawHtmlNodes: 0,
    referenceCount: 0,
  });
  assert.deepEqual(report.links, []);
  assert.throws(
    () => auditArchiveMarkdown(files, { ...pin, manifestSha256: "0".repeat(64) }),
    /manifest-pin/u
  );
  const edited = new Map(files);
  edited.set("blobs/" + hash(entryMarkdown), Buffer.from("[unverified](/media/outline.svg)"));
  assert.throws(() => auditArchiveMarkdown(edited, pin), /blob-hash/u);
});

test("reports bounded and invalid Markdown without partial link claims", () => {
  const oversized = fixture({ entryMarkdown: Buffer.alloc(128 * 1024 + 1, 0x20) });
  assert.equal(
    auditArchiveMarkdown(oversized.files, oversized.pin).markdown[0]!.state,
    "byte-limit"
  );
  const invalid = fixture({ entryMarkdown: Buffer.from([0xff, 0xfe]) });
  assert.equal(auditArchiveMarkdown(invalid.files, invalid.pin).markdown[0]!.state, "utf8-review");
  const openFrontmatter = fixture({ entryMarkdown: Buffer.from("---\n[unreviewed](/x)\n") });
  const pending = auditArchiveMarkdown(openFrontmatter.files, openFrontmatter.pin);
  assert.equal(pending.markdown[0]!.state, "frontmatter-review");
  assert.deepEqual(pending.links, []);

  assert.deepEqual(scanArchiveMarkdown(Buffer.from("[one](/x) [two](/y)"), 1), {
    state: "reference-limit",
    references: [],
    rawHtmlNodes: 0,
  });
});

test("audits the validated snapshot without consulting a caller getter", () => {
  const entryMarkdown = Buffer.from("[link](../lesson/#question-q-audit)");
  const { files, pin } = fixture({ entryMarkdown });
  class UnstableMap extends Map<string, Uint8Array> {
    override get(): never {
      throw Error("must read the verified snapshot only");
    }
  }
  const report = auditArchiveMarkdown(new UnstableMap(files), pin);
  assert.equal(report.links[0]!.state, "planned-document");
});

test("excludes frontmatter consistently with CommonMark line endings", () => {
  const lines = ["---", "marker: '[metadata](/hidden)'", "---", "[visible](/kept)"];
  for (const newline of ["\n", "\r\n", "\r"]) {
    assert.deepEqual(scanArchiveMarkdown(Buffer.from(lines.join(newline)), 2), {
      state: "scanned",
      references: [{ kind: "link", href: "/kept" }],
      rawHtmlNodes: 0,
    });
  }
});

async function originalPng() {
  return sharp({
    create: { width: 2, height: 3, channels: 4, background: { r: 8, g: 131, b: 84, alpha: 0.5 } },
  })
    .withMetadata({ orientation: 1, exif: { IFD0: { Artist: "Synthetic private metadata" } } })
    .png()
    .toBuffer();
}

test("decodes and normalizes only the permitted static PNG, retaining no original image or metadata", async () => {
  const png = await originalPng();
  const { files, pin } = fixture({
    pngAssets: [
      { id: "asset-allowed-png", bytes: png, parse: true },
      { id: "asset-without-parse", bytes: png, parse: false },
    ],
  });
  const proof = await auditArchivePngAssets(files, pin);
  const sameProof = await auditArchivePngAssets(files, pin);
  assert.deepEqual(proof, sameProof);
  const expected = await sharp(png)
    .autoOrient()
    .toColourspace("srgb")
    .png({ compressionLevel: 6, palette: false })
    .toBuffer();
  const normalized = await sharp(expected).metadata();
  assert.equal(normalized.exif, undefined);
  assert.deepEqual(
    proof.assets.map(asset => [asset.assetId, asset.state]),
    [
      ["asset-allowed-png", "normalized-png"],
      ["asset-graphic", "svg-review"],
      ["asset-omitted", "omitted"],
      ["asset-recording", "unsupported-media"],
      ["asset-unlinked", "unsupported-media"],
      ["asset-without-parse", "no-parse-grant"],
    ]
  );
  assert.deepEqual(proof.assets[0], {
    assetId: "asset-allowed-png",
    originalUrl: host + "/media/asset-allowed-png.png",
    originalSha256: hash(png),
    mediaType: "image/png",
    delivery: "included",
    localUrl: null,
    state: "normalized-png",
    width: 2,
    height: 3,
    normalizedBytes: expected.length,
    normalizedSha256: hash(expected),
  });
  assert.notEqual(hash(png), hash(expected));
  assert.ok(proof.assets.every(asset => asset.localUrl === null && !("bytes" in asset)));
  assert.ok(!JSON.stringify(proof).includes("Synthetic private metadata"));
  assert.equal(proof.manifestSha256, pin.manifestSha256);
});

test("distinguishes wrong formats, animation, bounded sizing, corrupted data and stale pins", async () => {
  const png = await originalPng();
  const large = Buffer.from(png);
  large.writeUInt32BE(5000, 16);
  large.writeUInt32BE(crc32(large.subarray(12, 29)), 29);
  const fakeAnimation = Buffer.alloc(20);
  fakeAnimation.writeUInt32BE(8, 0);
  fakeAnimation.write("acTL", 4);
  fakeAnimation.writeUInt32BE(2, 8);
  fakeAnimation.writeUInt32BE(crc32(fakeAnimation.subarray(4, 16)), 16);
  const animated = Buffer.concat([png.subarray(0, 33), fakeAnimation, png.subarray(33)]);
  const badStream = Buffer.from(png);
  for (let offset = 8; offset <= badStream.length - 12; ) {
    const size = badStream.readUInt32BE(offset);
    if (badStream.toString("latin1", offset + 4, offset + 8) === "IDAT") {
      badStream[offset + 8] ^= 1;
      const checksum = offset + 8 + size;
      badStream.writeUInt32BE(crc32(badStream.subarray(offset + 4, checksum)), checksum);
      break;
    }
    offset += size + 12;
  }
  const samples = [
    ["asset-animated", animated, "animation-review"],
    ["asset-corrupt", badStream, "decode-review"],
    ["asset-large", large, "pixel-limit"],
    ["asset-oversize", Buffer.alloc(4 * 1024 ** 2 + 1), "byte-limit"],
    ["asset-trailing", Buffer.concat([png, Buffer.from("trailing marker")]), "invalid-png"],
    ["asset-wrong", svg, "invalid-png"],
  ] as const;
  const { files, pin } = fixture({
    pngAssets: samples.map(([id, bytes]) => ({ id, bytes, parse: true })),
  });
  const report = await auditArchivePngAssets(files, pin);
  for (const [id, , state] of samples) {
    const row = report.assets.find(asset => asset.assetId === id)!;
    assert.equal(row.state, state);
    assert.ok(!("normalizedSha256" in row));
  }
  await assert.rejects(
    auditArchivePngAssets(files, { ...pin, manifestSha256: "0".repeat(64) }),
    /manifest-pin/u
  );
  const changed = new Map(files);
  changed.set("blobs/" + hash(animated), png);
  await assert.rejects(auditArchivePngAssets(changed, pin), /blob-hash/u);
});

test("holds static PNGs with invalid checksums in terminal and ancillary chunks", async () => {
  const png = await originalPng();
  const path = (kind: string) => {
    const updated = Buffer.from(png);
    for (let offset = 8; offset <= updated.length - 12; ) {
      const bytes = updated.readUInt32BE(offset);
      const checksum = offset + 8 + bytes;
      if (updated.toString("latin1", offset + 4, offset + 8) === kind) {
        updated[checksum] ^= 1;
        return updated;
      }
      offset = checksum + 4;
    }
    assert.fail("synthetic PNG is missing " + kind);
  };
  const { files, pin } = fixture({
    pngAssets: [
      { id: "asset-bad-iend", bytes: path("IEND"), parse: true },
      { id: "asset-bad-exif", bytes: path("eXIf"), parse: true },
    ],
  });
  const proof = await auditArchivePngAssets(files, pin);
  assert.deepEqual(
    proof.assets.filter(row => row.assetId.startsWith("asset-bad-")).map(row => row.state),
    ["invalid-png", "invalid-png"]
  );
});

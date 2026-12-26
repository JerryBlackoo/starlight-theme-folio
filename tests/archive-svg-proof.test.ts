import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { auditArchiveSvgAssets } from "../src/lib/archive-adapter.ts";

const svgHeader =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12">';
const origin = "https://svg-review.example.invalid";
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function fixture(sources: readonly { id: string; source: string; parse: boolean }[]) {
  const files = new Map<string, Uint8Array>();
  const rights = [];
  const assets = [];
  for (const { id, source, parse } of sources) {
    const bytes = Buffer.from(source);
    const blobSha256 = hash(bytes);
    const sourceUrl = origin + "/" + id + ".svg";
    const rightsId = "right-" + id;
    files.set("blobs/" + blobSha256, bytes);
    rights.push({
      id: rightsId,
      resourceId: id,
      resourceVersion: "v1",
      sourceUrl,
      decision: "full_archive",
      basis: "original",
      evidenceId: "proof-original-synthetic",
      grants: [
        "publish_catalog_metadata",
        "fetch_and_archive_body",
        "redistribute_body",
        ...(parse ? ["parse_body"] : []),
      ],
    });
    assets.push({
      id,
      resourceVersion: "v1",
      sourceUrl,
      rightsId,
      delivery: "included",
      mediaType: "image/svg+xml",
      blobSha256,
    });
  }
  const records = {
    rights,
    assets,
    categories: [],
    knowledge_points: [],
    documents: [],
    questions: [],
    occurrences: [],
  };
  const tables = Object.fromEntries(
    Object.entries(records).map(([name, rows]) => {
      const raw = Buffer.from(rows.map(row => JSON.stringify(row) + "\n").join(""));
      files.set(name + ".jsonl", raw);
      return [name, { rows: rows.length, sha256: hash(raw) }];
    })
  );
  const manifest = Buffer.from(
    JSON.stringify({ schemaVersion: "0.1.0", datasetVersion: "v1", audience: "public", tables })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: { manifestSha256: hash(manifest), datasetVersion: "v1", audience: "public" as const },
  };
}

test("sanitizes a bounded static drawing with individual rights and exposes only proof metadata", async () => {
  const original =
    '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n' +
    svgHeader +
    "\n<!-- original synthetic comment -->\n<title>Seed &amp; &lt;shape&gt;</title>" +
    '<g fill="#327"><path stroke="black" d="M0 0 L4 4"/></g>\n</svg>';
  const expected =
    '<svg height="12" viewBox="0 0 12 12" width="12" xmlns="http://www.w3.org/2000/svg">' +
    '<title>Seed &amp; &lt;shape&gt;</title><g fill="#327"><path d="M0 0 L4 4" stroke="black"></path></g></svg>';
  const { files, pin } = fixture([
    { id: "asset-approved", source: original, parse: true },
    { id: "asset-equivalent", source: expected, parse: true },
    { id: "asset-unapproved", source: original, parse: false },
  ]);
  const proof = await auditArchiveSvgAssets(files, pin);
  const approved = proof.assets[0]!;
  const equivalent = proof.assets[1]!;
  assert.equal(approved.state, "sanitized-svg");
  assert.equal(approved.originalSha256, hash(Buffer.from(original)));
  assert.equal(approved.normalizedSha256, hash(Buffer.from(expected)));
  assert.equal(approved.normalizedBytes, Buffer.byteLength(expected));
  assert.equal(approved.elementCount, 4);
  assert.equal(equivalent.state, "sanitized-svg");
  assert.equal(equivalent.normalizedSha256, approved.normalizedSha256);
  assert.equal(proof.assets[2]!.state, "no-parse-grant");
  assert.ok(proof.assets.every(row => row.localUrl === null && !("bytes" in row)));
  assert.ok(!JSON.stringify(proof).includes("Seed"));
  assert.ok(!JSON.stringify(proof).includes("<svg"));
});

test("holds unsupported XML and unbounded drawings before producing SVG proof", async () => {
  const samples = [
    ["asset-active", svgHeader + "<script/></svg>", "unsupported-svg"],
    ["asset-css", svgHeader + '<circle style="fill:red" r="2"/></svg>', "unsupported-svg"],
    ["asset-dtd", "<!DOCTYPE svg>" + svgHeader + "</svg>", "unsupported-svg"],
    ["asset-instruction", "<?asset metadata?>" + svgHeader + "</svg>", "unsupported-svg"],
    ["asset-ns", '<svg xmlns="urn:svg" width="2" height="2"/>', "unsupported-svg"],
    ["asset-dupe", svgHeader + '<circle r="2" r="3"/></svg>', "invalid-svg"],
    ["asset-malformed", svgHeader + "<g></svg>", "invalid-svg"],
    ["asset-bad-reference", svgHeader + "<title>&#xD800;</title></svg>", "invalid-svg"],
    [
      "asset-embedded",
      svgHeader + '<image href="https://external.example.invalid/asset.png"/></svg>',
      "unsupported-svg",
    ],
    ["asset-deep", svgHeader + "<g>".repeat(33) + "</g>".repeat(33) + "</svg>", "svg-limit"],
    ["asset-oversize", svgHeader + " ".repeat(128 * 1024) + "</svg>", "byte-limit"],
  ] as const;
  const { files, pin } = fixture(samples.map(([id, source]) => ({ id, source, parse: true })));
  const audit = await auditArchiveSvgAssets(files, pin);
  const states = new Map(audit.assets.map(row => [row.assetId, row]));
  for (const [id, , expected] of samples) {
    const row = states.get(id)!;
    assert.equal(row.state, expected, id);
    assert.ok(!("normalizedSha256" in row), id);
  }
  assert.ok(!JSON.stringify(audit).includes("external.example.invalid"));
});

test("uses owned checked bytes and verifies the pinned manifest before inspecting SVG", async () => {
  const original = svgHeader + '<circle cx="2" cy="3" r="1"/></svg>';
  const { files, pin } = fixture([{ id: "asset-confirmed", source: original, parse: true }]);
  class UnstableMap extends Map<string, Uint8Array> {
    override get(): never {
      throw Error("only the owned snapshot may be read");
    }
  }
  const result = await auditArchiveSvgAssets(new UnstableMap(files), pin);
  assert.equal(result.assets[0]!.state, "sanitized-svg");
  const edited = new Map(files);
  edited.set("blobs/" + hash(Buffer.from(original)), Buffer.from("edited bytes"));
  await assert.rejects(auditArchiveSvgAssets(edited, pin), /blob-hash/u);
  await assert.rejects(
    auditArchiveSvgAssets(files, { ...pin, manifestSha256: "0".repeat(64) }),
    /manifest-pin/u
  );
});

test("keeps referenced carriage returns stable on SVG reparse", async () => {
  const canonical =
    '<svg height="12" viewBox="0 0 12 12" width="12" xmlns="http://www.w3.org/2000/svg">' +
    "<title>Seed&#13;shape</title></svg>";
  const original = svgHeader + "<title>Seed&#13;shape</title></svg>";
  const { files, pin } = fixture([
    { id: "asset-first-pass", source: original, parse: true },
    { id: "asset-reparse", source: canonical, parse: true },
  ]);
  const result = await auditArchiveSvgAssets(files, pin);
  for (const proof of result.assets) {
    assert.equal(proof.state, "sanitized-svg");
    assert.equal(proof.normalizedSha256, hash(Buffer.from(canonical)));
  }
});

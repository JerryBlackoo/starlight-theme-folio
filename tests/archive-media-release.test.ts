import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import sharp from "sharp";
import {
  auditArchivePngAssets,
  auditArchiveSvgAssets,
  prepareArchiveMediaRelease,
} from "../src/lib/archive-adapter.ts";
import type { ArchiveDerivativeApproval } from "../src/lib/archive-media-release.ts";

const hash = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
const encode = (data: unknown) => Buffer.from(JSON.stringify(data));
const vector = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><!-- seed --><circle r="1"/></svg>'
);
const svgMedia = "image/svg+xml";
const pngMedia = "image/png";

async function fixture() {
  const png = await sharp({
    create: { width: 2, height: 3, channels: 3, background: "#334455" },
  })
    .png()
    .toBuffer();

  const inputs = [
    ["asset-svg", vector, svgMedia, true],
    ["asset-svg-copy", vector, svgMedia, true],
    ["asset-unreleased", vector, svgMedia, true],
    ["asset-denied", vector, svgMedia, false],
    ["asset-png", png, pngMedia, true],
  ] as const;
  const files = new Map<string, Uint8Array>();
  const rights = [];
  const assets = [];
  for (const [id, bytes, mediaType, parse] of inputs) {
    const blobSha256 = hash(bytes);
    const sourceUrl = "https://media-review.example.invalid/posts/" + id;
    const rightsId = "right-" + id;
    files.set("blobs/" + blobSha256, bytes);
    rights.push({
      id: rightsId,
      resourceId: id,
      resourceVersion: "v2",
      sourceUrl,
      decision: "full_archive",
      basis: "original",
      evidenceId: "proof-package-synthetic",
      grants: [
        "publish_catalog_metadata",
        "fetch_and_archive_body",
        "redistribute_body",
        ...(parse ? ["parse_body"] : []),
      ],
    });
    assets.push({
      id,
      resourceVersion: "v2",
      sourceUrl,
      rightsId,
      delivery: "included",
      mediaType,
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
  const manifest = encode({
    schemaVersion: "0.1.0",
    datasetVersion: "edition-v2",
    audience: "public",
    tables,
  });
  files.set("manifest.json", manifest);
  const pin = {
    manifestSha256: hash(manifest),
    datasetVersion: "edition-v2",
    audience: "public" as const,
  };
  const vectorAudit = await auditArchiveSvgAssets(files, pin);
  const pngAudit = await auditArchivePngAssets(files, pin);
  const svgProof = vectorAudit.assets.find(asset => asset.assetId === "asset-svg");
  const pngProof = pngAudit.assets.find(asset => asset.assetId === "asset-png");
  assert.equal(svgProof?.state, "sanitized-svg");
  assert.equal(pngProof?.state, "normalized-png");
  for (const row of [...vectorAudit.assets, ...pngAudit.assets]) {
    assert.ok(!("bytes" in row));
    assert.equal(row.localUrl, null);
  }

  const approvalFor = (assetId: string, normalizedOverride?: string): ArchiveDerivativeApproval => {
    const isPng = assetId === "asset-png";
    return {
      assetId,
      resourceVersion: "v2",
      originalSha256: hash(isPng ? png : vector),
      normalizedSha256:
        normalizedOverride ?? (isPng ? pngProof.normalizedSha256 : svgProof.normalizedSha256),
      evidenceId: "proof-approved-synthetic-release",
      profile: isPng ? "normalized-png-v1" : "static-svg-v1",
      redistributeDerivative: true,
    };
  };
  const releaseBytes = (approved: readonly unknown[], manifestSha256 = pin.manifestSha256) =>
    encode({
      schemaVersion: "archive-media-release/v1",
      packageManifestSha256: manifestSha256,
      assets: approved,
    });
  return { files, pin, approvalFor, releaseBytes };
}

test("materializes only exact independently approved derivatives and deduplicates matching files", async () => {
  const { files, pin, approvalFor, releaseBytes } = await fixture();
  const receipt = releaseBytes([
    approvalFor("asset-svg"),
    approvalFor("asset-svg-copy"),
    approvalFor("asset-png"),
    approvalFor("asset-denied"),
  ]);
  const result = await prepareArchiveMediaRelease(files, pin, receipt, { sha256: hash(receipt) });
  const assets = new Map(result.assets.map(row => [row.assetId, row]));
  assert.equal(assets.get("asset-svg")?.state, "materialized");
  assert.equal(assets.get("asset-svg-copy")?.localUrl, assets.get("asset-svg")?.localUrl);
  assert.equal(assets.get("asset-png")?.state, "materialized");
  assert.equal(assets.get("asset-denied")?.state, "no-parse-grant");
  assert.equal(assets.get("asset-denied")?.localUrl, null);
  assert.equal(assets.get("asset-unreleased")?.state, "not-approved");
  assert.equal(assets.get("asset-unreleased")?.localUrl, null);

  assert.equal(result.files.length, 2);
  for (const file of result.files) {
    assert.match(file.localUrl, /^\/archive-media\/[a-f0-9]{64}\.(?:png|svg)$/u);
    assert.equal(hash(file.bytes), file.sha256);
  }
  const svg = result.files.find(file => file.mediaType === svgMedia)!;
  assert.ok(!Buffer.from(svg.bytes).toString("utf8").includes("seed"));
});

test("binding mismatches and stale receipts cannot issue media paths", async () => {
  const { files, pin, approvalFor, releaseBytes } = await fixture();
  const clear = "0".repeat(64);
  const receipt = releaseBytes([
    { ...approvalFor("asset-svg"), resourceVersion: "v1" },
    { ...approvalFor("asset-svg-copy"), originalSha256: clear },
    { ...approvalFor("asset-unreleased"), profile: "normalized-png-v1" },
    approvalFor("asset-png", clear),
    approvalFor("asset-absent"),
  ]);
  const result = await prepareArchiveMediaRelease(files, pin, receipt, { sha256: hash(receipt) });
  const assets = new Map(result.assets.map(row => [row.assetId, row]));
  assert.equal(assets.get("asset-svg")?.state, "approval-does-not-match");
  assert.equal(assets.get("asset-svg-copy")?.state, "approval-does-not-match");
  assert.equal(assets.get("asset-unreleased")?.state, "approval-does-not-match");
  assert.equal(assets.get("asset-png")?.state, "derivative-digest-mismatch");
  assert.equal(assets.get("asset-png")?.delivery, "included");
  assert.deepEqual(result.unknownAssetIds, ["asset-absent"]);
  assert.ok(result.assets.every(row => row.localUrl === null));
  assert.deepEqual(result.files, []);
  await assert.rejects(
    prepareArchiveMediaRelease(files, pin, receipt, { sha256: clear }),
    /media-release-pin/u
  );
  const wrongPackage = releaseBytes([approvalFor("asset-svg")], clear);
  await assert.rejects(
    prepareArchiveMediaRelease(files, pin, wrongPackage, { sha256: hash(wrongPackage) }),
    /media-release-package/u
  );
});

test("release schema rejects duplicate rows and missing derivative permission before emission", async () => {
  const { files, pin, approvalFor, releaseBytes } = await fixture();
  const row = approvalFor("asset-svg");
  const duplicate = releaseBytes([row, row]);
  await assert.rejects(
    prepareArchiveMediaRelease(files, pin, duplicate, { sha256: hash(duplicate) }),
    /media-release-duplicate-asset/u
  );
  const denied = releaseBytes([{ ...row, redistributeDerivative: false }]);
  await assert.rejects(
    prepareArchiveMediaRelease(files, pin, denied, { sha256: hash(denied) }),
    /shape-media-release/u
  );
});

test("binds approvals to a single verified archive pin snapshot", async () => {
  const { files, pin, approvalFor, releaseBytes } = await fixture();
  const previous = Buffer.concat([files.get("manifest.json")!, Buffer.from("\n")]);
  const previousDigest = hash(previous);
  const receipt = releaseBytes([approvalFor("asset-svg")], previousDigest);
  let reads = 0;
  const unstablePin = {
    audience: pin.audience,
    datasetVersion: pin.datasetVersion,
    get manifestSha256() {
      reads += 1;
      return reads === 1 ? previousDigest : pin.manifestSha256;
    },
  };
  await assert.rejects(
    prepareArchiveMediaRelease(files, unstablePin, receipt, { sha256: hash(receipt) }),
    /manifest-pin/u
  );
  assert.equal(reads, 1);
});

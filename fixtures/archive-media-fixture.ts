import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { auditArchivePngAssets, auditArchiveSvgAssets } from "../src/lib/archive-adapter.ts";
import type { ArchiveDerivativeApproval } from "../src/lib/archive-media-release.ts";

export const hash = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
const encode = (data: unknown) => Buffer.from(JSON.stringify(data));
const vector = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><!-- seed --><circle r="1"/></svg>'
);
const svgMedia = "image/svg+xml";
const pngMedia = "image/png";

export async function fixture({
  svgSource = vector,
  heldSvgSource = svgSource,
  pngBytes,
}: {
  svgSource?: Uint8Array;
  heldSvgSource?: Uint8Array;
  pngBytes?: Uint8Array;
} = {}) {
  const png =
    pngBytes ??
    (await sharp({
      create: { width: 2, height: 3, channels: 3, background: "#334455" },
    })
      .png()
      .toBuffer());

  const inputs = [
    ["asset-svg", svgSource, svgMedia, true],
    ["asset-svg-copy", svgSource, svgMedia, true],
    ["asset-unreleased", heldSvgSource, svgMedia, true],
    ["asset-denied", svgSource, svgMedia, false],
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
  const heldProof = vectorAudit.assets.find(asset => asset.assetId === "asset-unreleased");
  assert.equal(heldProof?.state, "sanitized-svg");
  const pngProof = pngAudit.assets.find(asset => asset.assetId === "asset-png");
  assert.equal(svgProof?.state, "sanitized-svg");
  assert.equal(pngProof?.state, "normalized-png");
  for (const row of [...vectorAudit.assets, ...pngAudit.assets]) {
    assert.ok(!("bytes" in row));
    assert.equal(row.localUrl, null);
  }

  const approvalFor = (assetId: string, normalizedOverride?: string): ArchiveDerivativeApproval => {
    const isPng = assetId === "asset-png";
    const isHeld = assetId === "asset-unreleased";
    const proof = isPng ? pngProof : isHeld ? heldProof : svgProof;
    return {
      assetId,
      resourceVersion: "v2",
      originalSha256: hash(isPng ? png : isHeld ? heldSvgSource : svgSource),
      normalizedSha256: normalizedOverride ?? proof.normalizedSha256,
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
  return { files, pin, approvalFor, releaseBytes, heldProof };
}

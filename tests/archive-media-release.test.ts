import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareArchiveMediaRelease } from "../src/lib/archive-adapter.ts";
import { fixture, hash } from "../fixtures/archive-media-fixture.ts";

const svgMedia = "image/svg+xml";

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

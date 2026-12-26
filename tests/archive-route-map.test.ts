import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { planArchiveRoutes } from "../src/lib/archive-route-map.ts";

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const body = Buffer.from("An original example with one short exercise.\n");
const bodyHash = hash(body);
const host = "https://route-fixture.example.invalid";

function exchange(
  docs: { id: string; url: string; included?: boolean }[],
  occurrenceIds: ReadonlyMap<string, readonly string[]> = new Map(),
  datasetVersion = "route-fixture-v1"
) {
  const occurrences = docs.flatMap(d =>
    (occurrenceIds.get(d.id) ?? []).map(id => ({
      id,
      questionId: "q-original",
      documentId: d.id,
      startByte: 0,
      endByte: body.length,
      fragmentSha256: bodyHash,
    }))
  );
  const tables = {
    rights: docs.map(d => ({
      id: d.id.replace("doc-", "right-"),
      resourceId: d.id,
      resourceVersion: "v1",
      sourceUrl: d.url,
      decision: d.included === false ? "metadata_only" : "full_archive",
      grants:
        d.included === false
          ? ["publish_catalog_metadata"]
          : [
              "publish_catalog_metadata",
              "fetch_and_archive_body",
              "redistribute_body",
              "parse_body",
              "publish_fulltext_index",
            ],
      basis: d.included === false ? "metadata_permission" : "original",
      evidenceId: "proof-route-fixture",
    })),
    documents: docs.map(d => ({
      id: d.id,
      title: null,
      sourceUrl: d.url,
      rightsId: d.id.replace("doc-", "right-"),
      resourceVersion: "v1",
      delivery: d.included === false ? "metadata_only" : "included",
      mediaType: d.included === false ? null : "text/plain",
      blobSha256: d.included === false ? null : bodyHash,
      categoryIds: [],
      assetIds: [],
    })),
    categories: [],
    knowledge_points: [],
    assets: [],
    questions: occurrences.length
      ? [{ id: "q-original", primaryOccurrenceId: "occ-initial", knowledgePointIds: [] }]
      : [],
    occurrences,
  };
  const files = new Map<string, Uint8Array>();
  const manifestTables = Object.fromEntries(
    Object.entries(tables).map(([name, entries]) => {
      const bytes = Buffer.from(entries.map(entry => JSON.stringify(entry) + "\n").join(""));
      files.set(name + ".jsonl", bytes);
      return [name, { rows: entries.length, sha256: hash(bytes) }];
    })
  );
  if (docs.some(d => d.included !== false)) files.set("blobs/" + bodyHash, body);
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: "0.1.0",
      datasetVersion,
      audience: "public",
      tables: manifestTables,
    })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: { manifestSha256: hash(manifest), datasetVersion, audience: "public" as const },
  };
}

const encodedPath = "/posts/review/%E7%BA%BF%E6%80%A7%E4%BB%A3%E6%95%B0/";
const first = { id: "doc-first", url: host + encodedPath };
const withheld = { id: "doc-withheld", url: host + "/posts/withheld/", included: false };
const second = { id: "doc-second", url: host + "/posts/review/original-two/" };

test("plans the included source hierarchy on the local origin and accounts for omitted records", () => {
  const { files, pin } = exchange([withheld, first]);
  const plan = planArchiveRoutes(files, pin);
  assert.deepEqual(plan.routes, [
    {
      documentId: first.id,
      sourceUrl: first.url,
      localPath: "/archive-content" + encodedPath,
      aliases: ["/archive-content" + encodedPath.slice(0, -1)],
      questionAnchors: [],
    },
  ]);
  assert.deepEqual(plan.withheld, [{ documentId: withheld.id, delivery: "metadata_only" }]);
  assert.equal(plan.manifestSha256, pin.manifestSha256);
  assert.equal(plan.datasetVersion, pin.datasetVersion);
  assert.ok(!JSON.stringify(plan).includes("short exercise"));
});

test("legacy aliases preserve the explicitly declared address in encoded forms with and without slash", () => {
  const { files, pin } = exchange([first]);
  const plan = planArchiveRoutes(files, pin, [{ documentId: first.id, path: "/posts/旧讲义" }]);
  assert.deepEqual(plan.routes[0]!.aliases, [
    "/archive-content" + encodedPath.slice(0, -1),
    "/posts/%E6%97%A7%E8%AE%B2%E4%B9%89",
    "/posts/%E6%97%A7%E8%AE%B2%E4%B9%89/",
  ]);
});

test("routes fail closed on slash variants, case variants, origin collisions and NFC equivalents", () => {
  const pairs = [
    [host + "/posts/a", host + "/posts/a/"],
    [host + "/posts/Mixed/", host + "/posts/mixed/"],
    [host + "/posts/shared/", "https://other.example.invalid/posts/shared/"],
    [host + "/posts/caf%C3%A9/", host + "/posts/cafe%CC%81/"],
  ];
  for (const [left, right] of pairs) {
    const { files, pin } = exchange([
      { ...first, url: left! },
      { ...second, url: right! },
    ]);
    assert.throws(() => planArchiveRoutes(files, pin), /route-collision/u);
  }
});

test("explicit aliases cannot resolve off-origin, escape segments, run on current roots or mask another alias", () => {
  const { files, pin } = exchange([first, second, withheld]);
  for (const path of [
    "https://route-fixture.example.invalid/posts/item",
    "//other.example.invalid/posts/item",
    "/posts/before//after",
    "/posts/%2E%2E/private",
    "/posts/a%2Fb",
    "/posts/a%5Cb",
    "/posts/a%00b",
    "/posts/old\u200b",
    "/posts/old%E2%80%8B",
    "/posts/old%E2%80%AE",
    "/posts/old%C2%A0",
    "/posts/old%EF%BB%BF",
    "/posts/old%F0%9F%AB%A9",
    "/posts/%252e%252e",
    "/posts/a?print=1",
    "/posts/a#different",
    "/posts/／fullwidth",
    "/fixtures/reading/",
    "/posts/",
  ]) {
    assert.throws(() => planArchiveRoutes(files, pin, [{ documentId: first.id, path }]), /route-/u);
  }
  assert.throws(
    () =>
      planArchiveRoutes(files, pin, [
        { documentId: first.id, path: "/posts/old" },
        { documentId: second.id, path: "/posts/OLD/" },
      ]),
    /route-collision/u
  );
  for (const documentId of [withheld.id, "doc-missing"]) {
    assert.throws(
      () => planArchiveRoutes(files, pin, [{ documentId, path: "/posts/old" }]),
      /route-alias-document/u
    );
  }
});

test("question anchors remain stable across table order and dataset version", () => {
  const occurrences = new Map([
    [first.id, ["occ-repeat", "occ-initial"]],
    [second.id, ["occ-second"]],
  ]);
  const original = exchange([first, second], occurrences);
  const revised = exchange(
    [second, first],
    new Map([
      [first.id, ["occ-initial", "occ-repeat"]],
      [second.id, ["occ-second"]],
    ]),
    "route-fixture-v2"
  );
  const firstPlan = planArchiveRoutes(original.files, original.pin);
  const revisedPlan = planArchiveRoutes(revised.files, revised.pin);
  assert.deepEqual(firstPlan.routes, revisedPlan.routes);
  assert.deepEqual(
    firstPlan.routes.map(route => route.questionAnchors),
    [
      [
        {
          questionId: "q-original",
          anchor: "question-q-original",
          occurrenceIds: ["occ-initial", "occ-repeat"],
        },
      ],
      [{ questionId: "q-original", anchor: "question-q-original", occurrenceIds: ["occ-second"] }],
    ]
  );
  assert.notEqual(firstPlan.datasetVersion, revisedPlan.datasetVersion);
});

test("untrusted or edited manifest fails before the route stage", () => {
  const { files, pin } = exchange([first]);
  assert.throws(
    () => planArchiveRoutes(files, { ...pin, manifestSha256: "0".repeat(64) }),
    /manifest-pin/u
  );
  const changed = new Map(files);
  changed.set("documents.jsonl", Buffer.from("{}\n"));
  assert.throws(() => planArchiveRoutes(changed, pin), /table-hash/u);
});

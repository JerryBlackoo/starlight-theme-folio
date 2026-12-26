/** Original synthetic-only metadata projection and built endpoint checks. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { archiveRenderFixture } from "../fixtures/archive-render-fixture.mjs";
import type { TrustedArchivePin } from "../src/lib/archive-adapter.ts";
import {
  buildPublicMetadataFeeds,
  fixturePublicMetadataFeeds,
} from "../src/lib/public-metadata-feed.ts";

const hash = (value: Uint8Array) => createHash("sha256").update(value).digest("hex");
const bytes = (value: unknown) => Buffer.from(JSON.stringify(value));
const fixture = () => {
  const f = archiveRenderFixture();
  return { files: f.files as Map<string, Uint8Array>, pin: f.pin as TrustedArchivePin };
};
function replaceTable(
  f: ReturnType<typeof fixture>,
  table: string,
  change: (rows: Record<string, unknown>[]) => void
) {
  const file = `${table}.jsonl`;
  const rows = Buffer.from(f.files.get(file)!)
    .toString("utf8")
    .trimEnd()
    .split("\n")
    .map(line => JSON.parse(line));
  change(rows);
  const updated = Buffer.from(rows.map(row => JSON.stringify(row) + "\n").join(""));
  f.files.set(file, updated);
  const manifest = JSON.parse(Buffer.from(f.files.get("manifest.json")!).toString("utf8"));
  manifest.tables[table] = { rows: rows.length, sha256: hash(updated) };
  f.files.set("manifest.json", bytes(manifest));
  f.pin = { ...f.pin, manifestSha256: hash(f.files.get("manifest.json")!) };
}

test("only eligible public titles and source locators, never source bodies", () => {
  const f = fixturePublicMetadataFeeds();
  for (const output of Object.values(f)) {
    for (const expected of [
      "Arithmetic and matrix notes",
      "Plain observation note",
      "Registered exercise",
      "https://archive-reading.example.invalid/math/",
      "https://archive-reading.example.invalid/note/",
      "https://archive-reading.example.invalid/question/",
    ])
      assert.ok(output.includes(expected));
    for (const forbidden of [
      "Catalog entry",
      "Reading permission unavailable",
      "/catalog/",
      "/no-parse/",
      "Original observation note.",
      "Compute two plus three.",
      "Answer: five.",
      "This body must not be rendered",
      "proof-math",
      "blobSha256",
      "fragmentSha256",
    ])
      assert.ok(!output.includes(forbidden));
  }
  assert.equal((f.rss.match(/<item>/g) ?? []).length, 3);
  assert.equal(f.llms, f.markdown);
});

test("private audience, stale pin and catalog-grant removal cannot publish metadata", () => {
  const f = fixture();
  const stale = f.pin;
  replaceTable(f, "rights", rows => {
    assert.ok(Array.isArray(rows[0]!.grants));
    rows[0]!.grants = rows[0]!.grants.filter(value => value !== "publish_catalog_metadata");
  });
  assert.throws(() => buildPublicMetadataFeeds(f.files, stale), /manifest-pin/);
  assert.throws(() => buildPublicMetadataFeeds(f.files, f.pin), /catalog-grant/);
  const g = fixture();
  const manifest = JSON.parse(Buffer.from(g.files.get("manifest.json")!).toString("utf8"));
  manifest.audience = "private";
  g.files.set("manifest.json", bytes(manifest));
  const repin = { ...g.pin, manifestSha256: hash(g.files.get("manifest.json")!) };
  assert.throws(() => buildPublicMetadataFeeds(g.files, repin), /destination-version/);
  assert.throws(
    () =>
      buildPublicMetadataFeeds(g.files, {
        ...repin,
        audience: "private",
      } as unknown as TrustedArchivePin),
    /trusted-pin/
  );
});

test("public metadata is escaped as data in XML and Markdown", () => {
  const f = fixture();
  replaceTable(f, "documents", rows => {
    rows[0]!.title = 'Synthetic <tag> [label] & "quote"';
  });
  const result = buildPublicMetadataFeeds(f.files, f.pin);
  assert.ok(result.rss.includes("Synthetic &lt;tag&gt; [label] &amp; &quot;quote&quot;"));
  assert.ok(!result.rss.includes("<tag>"));
  assert.ok(result.markdown.includes("Synthetic &lt;tag&gt; \\[label\\] &amp;"));
  assert.ok(!result.markdown.includes("<tag>"));
});

const dist = process.env.FOLIO_METADATA_FEED_DIST;
test(
  "actual built fixture endpoint bytes and unchanged global-disabled outputs",
  { skip: !dist },
  () => {
    const root = join(dist!, "fixtures", "metadata-feed");
    const expected = fixturePublicMetadataFeeds();
    assert.equal(readFileSync(join(root, "catalog.md"), "utf8"), expected.markdown);
    assert.equal(readFileSync(join(root, "llms.txt"), "utf8"), expected.llms);
    assert.equal(readFileSync(join(root, "rss.xml"), "utf8"), expected.rss);
    for (const forbidden of ["raw", "llms.txt", "rss.xml", "mcp"])
      assert.equal(existsSync(join(dist!, forbidden)), false);
  }
);

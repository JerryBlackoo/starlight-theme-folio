import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { archiveRenderFixture } from "../fixtures/archive-render-fixture.mjs";
import {
  activateArchive,
  readCurrentArchive,
  readCurrentArchivePackage,
} from "../scripts/import-archive.mjs";
import { ArchiveRenderError, renderCurrentArchive } from "../src/lib/archive-renderer.ts";

const hash = (value: Uint8Array) => createHash("sha256").update(value).digest("hex");
type Package = ReturnType<typeof archiveRenderFixture>;
async function withStore(
  run: (storeDirectory: string, inputDirectory: string, fixture: Package) => Promise<void>,
  fixture = archiveRenderFixture()
) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "folio-render-test-"));
  const storeDirectory = path.join(root, "store"),
    inputDirectory = path.join(root, "input");
  try {
    await fs.mkdir(storeDirectory, { mode: 0o700 });
    await fs.mkdir(inputDirectory, { mode: 0o700 });
    for (const [name, bytes] of fixture.files) {
      const target = path.join(inputDirectory, name);
      await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
      await fs.writeFile(target, bytes, { mode: 0o600 });
    }
    await run(storeDirectory, inputDirectory, fixture);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
async function activate(storeDirectory: string, inputDirectory: string, fixture: Package) {
  const result = await activateArchive({ storeDirectory, inputDirectory, pin: fixture.pin });
  assert.ok(result);
  assert.equal(result.status, "ACTIVATED");
}
function replaceMathBody(source: string) {
  const fixture = archiveRenderFixture();
  const rows = JSON.parse(
    "[" + fixture.files.get("documents.jsonl")!.toString().trim().split("\n").join(",") + "]"
  );
  const row = rows.find((r: { id: string }) => r.id === "doc-math")!;
  fixture.files.delete(`blobs/${row.blobSha256}`);
  const body = Buffer.from(source);
  row.blobSha256 = hash(body);
  fixture.files.set(`blobs/${row.blobSha256}`, body);
  const raw = Buffer.from(rows.map((r: unknown) => JSON.stringify(r) + "\n").join(""));
  fixture.files.set("documents.jsonl", raw);
  const manifest = JSON.parse(fixture.files.get("manifest.json")!.toString());
  manifest.tables.documents.sha256 = hash(raw);
  const bytes = Buffer.from(JSON.stringify(manifest));
  fixture.files.set("manifest.json", bytes);
  fixture.pin.manifestSha256 = hash(bytes);
  return fixture;
}
async function digestStore(directory: string, prefix = ""): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const item of await fs.readdir(directory, { withFileTypes: true })) {
    const relative = prefix + item.name,
      target = path.join(directory, item.name);
    if (item.isDirectory()) Object.assign(result, await digestStore(target, relative + "/"));
    else {
      assert.ok(item.isFile());
      result[relative] = hash(await fs.readFile(target));
    }
  }
  return result;
}

test("actual activation produces source-bound MathML, original notes and explicit unavailable states", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const before = await digestStore(store);
    const result = await renderCurrentArchive({ storeDirectory: store });
    assert.equal(result.status, "available");
    assert.deepEqual(result.pin, fixture.pin);
    assert.deepEqual(
      result.documents.map(d => [d.id, d.status]),
      [
        ["doc-math", "rendered"],
        ["doc-note", "rendered"],
        ["doc-catalog", "unavailable"],
        ["doc-no-parse", "unavailable"],
        ["doc-question", "unavailable"],
      ]
    );
    const math = result.documents[0]!;
    assert.equal(math.metadata?.sourceId, "doc-math");
    assert.equal(math.metadata?.pagefind, false);
    assert.deepEqual(math.metadata?.categoryPath, [["cat-notes"]]);
    assert.equal(math.metadata?.questionCount, 0);
    const html = math.parts
      .filter(p => p.kind === "html")
      .map(p => p.html)
      .join("");
    assert.match(html, /<math[ >]/u);
    assert.match(html, /<mtable/u);
    assert.match(html, /encoding="application\/x-tex"/u);
    assert.match(html, /\(x\+1\)\^2=x\^2\+2x\+1/u);
    assert.match(html, /folio-table-wrap/u);
    assert.doesNotMatch(html, /katex-html|<script|<iframe|<img|folio-import-code/u);
    assert.deepEqual(
      math.parts.filter(p => p.kind === "code").map(p => p.lang),
      ["ts", "text"]
    );
    assert.deepEqual(math.fallbackLanguages, ["mermaid"]);
    assert.deepEqual(await digestStore(store), before);
  }));

test("plain text is literal and source bytes remain bound to their exact hash", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const result = await renderCurrentArchive({ storeDirectory: store });
    const note = result.documents[1]!;
    assert.equal(note.parts.length, 1);
    assert.equal(note.parts[0]!.kind, "plain");
    if (note.parts[0]!.kind === "plain") {
      assert.match(note.parts[0]!.text, /\$x\^2\$ and \*\*two asterisks\*\*/u);
      assert.equal(hash(Buffer.from(note.parts[0]!.text)), note.bodySha256);
    }
    assert.ok(Object.isFrozen(result) && Object.isFrozen(note) && Object.isFrozen(note.parts));
  }));

test("catalog-only, missing parse grant and registered question bodies do not become HTML", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const { documents } = await renderCurrentArchive({ storeDirectory: store });
    assert.deepEqual(
      documents.slice(2).map(d => d.reason),
      ["metadata_only", "parse-body-not-permitted", "question-structure-required"]
    );
    for (const document of documents.slice(2)) {
      assert.deepEqual(document.parts, []);
      assert.equal(document.bodySha256, null);
      assert.equal(document.metadata, null);
    }
    assert.doesNotMatch(JSON.stringify(documents), /Answer: five|body must not be rendered/u);
  }));

test("the old metadata-only entry stays body-free and package bytes are owned per read", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const metadata = await readCurrentArchive({ storeDirectory: store });
    assert.equal(Object.hasOwn(metadata!, "files"), false);
    const first = await readCurrentArchivePackage({ storeDirectory: store });
    first!.files!.get("documents.jsonl")!.fill(0);
    const second = await readCurrentArchivePackage({ storeDirectory: store });
    assert.deepEqual(second!.files!.get("documents.jsonl"), fixture.files.get("documents.jsonl"));
    assert.deepEqual(second!.pin, metadata!.pin);
  }));

test("no current version remains distinct from an invalid store", async () =>
  withStore(async store => {
    const empty = await renderCurrentArchive({ storeDirectory: store });
    assert.deepEqual(empty, { status: "no-active-archive", pin: null, documents: [] });
    await fs.writeFile(path.join(store, "current.json"), "{}", { mode: 0o600 });
    await assert.rejects(renderCurrentArchive({ storeDirectory: store }));
  }));

test("actual renderer uses no network access", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const original = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      throw new Error("Network access is forbidden in this fixture");
    };
    try {
      await renderCurrentArchive({ storeDirectory: store });
      assert.equal(calls, 0);
    } finally {
      globalThis.fetch = original;
    }
  }));

test("invalid math fails explicitly instead of claiming a faithful formula", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    await assert.rejects(
      renderCurrentArchive({ storeDirectory: store }),
      (error: unknown) => error instanceof ArchiveRenderError && error.code === "MATH_UNSUPPORTED"
    );
  }, replaceMathBody("## Formula\n\n$\\originalUnknownMacro{a}$\n")));

test("oversized admitted source is refused before the display pipeline", async () =>
  withStore(
    async (store, input, fixture) => {
      await activate(store, input, fixture);
      await assert.rejects(
        renderCurrentArchive({ storeDirectory: store }),
        (error: unknown) => error instanceof ArchiveRenderError && error.code === "BODY_LIMIT"
      );
    },
    replaceMathBody("a".repeat(2 * 1024 ** 2 + 1))
  ));

test("nested fenced code remains an ordered inert part and keeps its language", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const math = (await renderCurrentArchive({ storeDirectory: store })).documents[0]!;
    assert.deepEqual(
      math.parts.map(p => p.kind),
      ["html", "code", "html"]
    );
    const code = math.parts[1]!;
    if (code.kind === "code") {
      assert.equal(code.code, "export const original = 3;");
      assert.equal(code.lang, "ts");
    }
    const html = math.parts
      .filter(p => p.kind === "html")
      .map(p => p.html)
      .join("");
    assert.match(html, /<blockquote>/u);
    assert.match(html, /<\/blockquote>/u);
  }, replaceMathBody("## Example\r\n\r\n> Quoted code.\r\n>\r\n> ```ts\r\n> export const original = 3;\r\n> ```\r\n\r\nAfter the quote.\r\n")));

test("changed current pointer or stored body is never replaced by the fixture", async () =>
  withStore(async (store, input, fixture) => {
    await activate(store, input, fixture);
    const pointer = path.join(store, "current.json");
    const value = JSON.parse(await fs.readFile(pointer, "utf8"));
    value.datasetVersion = "another-version";
    await fs.writeFile(pointer, JSON.stringify(value), { mode: 0o600 });
    await assert.rejects(renderCurrentArchive({ storeDirectory: store }));
  }));

test("reading links use the local sibling only for an available exact source", async () =>
  withStore(
    async (store, input, fixture) => {
      await activate(store, input, fixture);
      const result = await renderCurrentArchive({ storeDirectory: store });
      const note = result.documents.find(row => row.id === "doc-math");
      assert.equal(note?.status, "rendered");
      const html = note!.parts.map(part => (part.kind === "html" ? part.html : "")).join("");
      assert.match(html, /href="\.\.\/doc-note\/">Open the original observation note<\/a>/u);
      assert.match(html, /href="\.\.\/doc-note\/">Observation note reference<\/a>/u);
      assert.match(html, /href="#matrix">Jump to the matrix<\/a>/u);
      assert.match(html, /href="https:\/\/archive-reading\.example\.invalid\/catalog\/"/u);
      assert.match(html, /href="https:\/\/archive-reading\.example\.invalid\/question\/"/u);
      assert.match(
        html,
        /href="https:\/\/external-reading\.example\.invalid\/notes\/\?mode=original#overview"/u
      );
      assert.doesNotMatch(html, /href="\.\.\/doc-(?:catalog|question)\//u);
    },
    archiveRenderFixture({ linkExamples: true })
  ));

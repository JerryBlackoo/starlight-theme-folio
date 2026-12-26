import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  ArchiveImportError,
  activateArchive,
  readCurrentArchive,
} from "../scripts/import-archive.mjs";
import { fixture, pack, writePackage, hash } from "./fixtures/archive-import-fixture.mjs";

const exec = promisify(execFile);
const script = fileURLToPath(new URL("../scripts/import-archive.mjs", import.meta.url));
async function setup(t, options) {
  const root = await fs.mkdtemp(join(tmpdir(), "folio-import-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const inputDirectory = join(root, "input");
  const storeDirectory = join(root, "store");
  const data = pack(fixture(options));
  await writePackage(inputDirectory, data.files);
  await fs.mkdir(storeDirectory, { mode: 0o700 });
  return { root, inputDirectory, storeDirectory, ...data };
}
async function nextPackage(context, data = fixture({ version: "original-v2" })) {
  const result = pack(data);
  const inputDirectory = join(context.root, `input-${result.pin.manifestSha256}`);
  await writePackage(inputDirectory, result.files);
  return { ...result, inputDirectory, storeDirectory: context.storeDirectory };
}
async function absent(path) {
  await assert.rejects(fs.stat(path), { code: "ENOENT" });
}
async function unchanged(storeDirectory, pointer, manifestSha256) {
  assert.deepEqual(await fs.readFile(join(storeDirectory, "current.json")), pointer);
  assert.equal((await readCurrentArchive({ storeDirectory })).pin.manifestSha256, manifestSha256);
  assert.deepEqual(await fs.readdir(join(storeDirectory, "staging")), []);
  await absent(join(storeDirectory, ".activation.lock"));
}

test("stages exact original bytes and returns metadata, retaining zero-question, unclassified and independent entries", async t => {
  const context = await setup(t);
  const result = await activateArchive(context);
  assert.equal(result.status, "ACTIVATED");
  assert.equal(result.durability, "SYNCED");
  assert.equal(result.files, context.files.size);
  const current = await readCurrentArchive(context);
  assert.deepEqual(current.pin, context.pin);
  assert.equal(current.catalog.documents.length, 5);
  assert.equal(current.catalog.questions.length, 1);
  assert.equal(current.catalog.assets[0].id, "asset-independent");
  assert.deepEqual(current.catalog.documents.find(row => row.id === "doc-zero").categoryIds, []);
  for (const id of ["doc-catalog", "doc-unknown", "doc-blocked"]) {
    const row = current.catalog.documents.find(value => value.id === id);
    assert.equal(row.bodyIncluded, false);
    assert.equal(row.fulltextEligible, false);
  }
  assert.ok(!JSON.stringify(current).includes("Compute 4 + 5."));
  const version = join(context.storeDirectory, "versions", context.pin.manifestSha256);
  for (const [name, bytes] of context.files)
    assert.deepEqual(await fs.readFile(join(version, "package", name)), bytes);
  const pointer = JSON.parse(
    await fs.readFile(join(context.storeDirectory, "current.json"), "utf8")
  );
  assert.equal(pointer.catalogSha256, hash(await fs.readFile(join(version, "catalog.json"))));
  assert.equal((await fs.stat(version)).mode & 0o777, 0o700);
  assert.equal((await fs.stat(join(version, "catalog.json"))).mode & 0o777, 0o600);
});

test("forward A to B publishes a complete pointer and preserves A; repeated B is unchanged", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const pointerA = await fs.readFile(join(context.storeDirectory, "current.json"));
  const next = await nextPackage(context);
  let stop = false;
  const observations = [];
  const reader = (async () => {
    while (!stop)
      observations.push(
        JSON.parse(await fs.readFile(join(context.storeDirectory, "current.json"), "utf8"))
          .manifestSha256
      );
  })();
  let result;
  try {
    result = await activateArchive(next);
  } finally {
    stop = true;
    await reader;
  }
  assert.equal(result.previousManifestSha256, context.pin.manifestSha256);
  assert.ok(observations.length > 0);
  assert.ok(
    observations.every(value =>
      [context.pin.manifestSha256, next.pin.manifestSha256].includes(value)
    )
  );
  assert.notDeepEqual(await fs.readFile(join(context.storeDirectory, "current.json")), pointerA);
  assert.deepEqual(
    (await fs.readdir(join(context.storeDirectory, "versions"))).sort(),
    [context.pin.manifestSha256, next.pin.manifestSha256].sort()
  );
  for (const [name, bytes] of context.files)
    assert.deepEqual(
      await fs.readFile(
        join(context.storeDirectory, "versions", context.pin.manifestSha256, "package", name)
      ),
      bytes
    );
  const pointerB = await fs.readFile(join(context.storeDirectory, "current.json"));
  assert.equal((await activateArchive(next)).status, "UNCHANGED");
  await unchanged(context.storeDirectory, pointerB, next.pin.manifestSha256);
  await assert.rejects(activateArchive(context), { code: "HISTORICAL_ACTIVATION_REQUIRES_REVIEW" });
  await unchanged(context.storeDirectory, pointerB, next.pin.manifestSha256);
});

for (const [label, change] of [
  ["a corrupted table hash", data => data.files.set("categories.jsonl", Buffer.from("[]\n"))],
  [
    "a corrupted blob hash",
    data =>
      data.files.set(
        [...data.files.keys()].find(name => name.startsWith("blobs/")),
        Buffer.from("damaged")
      ),
  ],
  [
    "a mismatched independent manifest pin",
    data => {
      data.pin.manifestSha256 = "0".repeat(64);
    },
  ],
  ["a missing mandatory table", data => data.files.delete("rights.jsonl")],
]) {
  test(`rejects ${label}, preserves active bytes and isolates a content-free report`, async t => {
    const context = await setup(t);
    await activateArchive(context);
    const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
    const next = pack(fixture({ version: "original-v2" }));
    change(next);
    const inputDirectory = join(context.root, "invalid");
    await writePackage(inputDirectory, next.files);
    let rejected;
    await assert.rejects(
      activateArchive({ inputDirectory, storeDirectory: context.storeDirectory, pin: next.pin }),
      error => {
        rejected = error;
        return error instanceof ArchiveImportError && error.code === "CONTRACT_REJECTED";
      }
    );
    await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
    assert.ok(rejected.reportPath.startsWith("rejections/"));
    const report = await fs.readFile(join(context.storeDirectory, rejected.reportPath), "utf8");
    assert.equal(JSON.parse(report).status, "REJECTED");
    for (const sensitive of ["Compute 4 + 5.", "example.invalid", "doc-lesson", inputDirectory])
      assert.ok(!report.includes(sensitive));
    assert.equal(
      (await fs.stat(join(context.storeDirectory, rejected.reportPath))).mode & 0o777,
      0o600
    );
  });
}

for (const [label, change] of [
  [
    "unlicensed body redistribution",
    value => {
      value.rows.rights[0].grants = value.rows.rights[0].grants.filter(
        grant => grant !== "redistribute_body"
      );
    },
  ],
  [
    "body attached to metadata-only rights",
    value => {
      value.rows.documents[2].blobSha256 = value.rows.documents[0].blobSha256;
      value.rows.documents[2].mediaType = "text/markdown";
    },
  ],
  [
    "rights scoped to another resource",
    value => {
      value.rows.rights[0].resourceId = "doc-other";
    },
  ],
  [
    "an invalid blob-relative path in schema",
    value => {
      value.rows.documents[0].blobSha256 = "../outside";
    },
  ],
  [
    "an extra schema field",
    value => {
      value.rows.documents[0].unexpected = true;
    },
  ],
  [
    "a category cycle",
    value => {
      value.rows.categories[0].parentId = "cat-addition";
    },
  ],
]) {
  test(`rejects ${label} even when the changed raw table and manifest hashes match`, async t => {
    const context = await setup(t);
    await activateArchive(context);
    const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
    const value = fixture({ version: "original-v2" });
    change(value);
    const next = await nextPackage(context, value);
    await assert.rejects(activateArchive(next), { code: "CONTRACT_REJECTED" });
    await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
  });
}

for (const [body, code] of [
  ["# Original\n\n<UnknownWidget />\n", "CONTENT_MARKUP"],
  ["# Original\n\n<UnknownWidget value={1}\n", "CONTENT_MARKUP"],
  ["# Original\n\n<script></script>\n", "CONTENT_MARKUP"],
  ["import Widget from './widget.mjs';\n", "CONTENT_MODULE"],
  ["export const value = 1;\n", "CONTENT_MODULE"],
  ["---\ntitle: Original\n---\n", "CONTENT_FRONTMATTER"],
  ["Original\u0000text", "CONTENT_CONTROL_CHARACTER"],
  ["\uFEFFOriginal", "CONTENT_CONTROL_CHARACTER"],
  ["![original](https://original-import.example.invalid/image.png)", "CONTENT_EMBED"],
  ["[local](../local-file)", "CONTENT_LINK"],
]) {
  test(`content admission refuses ${code}: ${JSON.stringify(body.slice(0, 40))}`, async t => {
    const context = await setup(t);
    await activateArchive(context);
    const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
    const next = await nextPackage(context, fixture({ version: "original-v2", body }));
    await assert.rejects(activateArchive(next), { code });
    await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
  });
}

test("keeps fenced and inline examples inert, preserves math/CRLF bytes, and never fetches source links", async t => {
  const body =
    "# Original\r\n\r\n`<UnknownWidget />`\r\n\r\n```js\r\nimport example from './not-loaded.mjs';\r\n```\r\n\r\n$a < X$ and [reference](https://original-import.example.invalid/reference).\r\n";
  const context = await setup(t, { body });
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Network must not be used");
  });
  await activateArchive(context);
  await readCurrentArchive(context);
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(
    await fs.readFile(
      join(
        context.storeDirectory,
        "versions",
        context.pin.manifestSha256,
        "package",
        "blobs",
        hash(Buffer.from(body))
      )
    ),
    Buffer.from(body)
  );
});

for (const mediaType of [
  "text/mdx",
  "text/html",
  "image/svg+xml",
  "application/javascript",
  "image/png",
]) {
  test(`fails closed for unsupported ${mediaType}, without silently removing or transforming the body`, async t => {
    const context = await setup(t, { mediaType });
    await assert.rejects(activateArchive(context), { code: "UNSUPPORTED_CONTENT_TYPE" });
    await absent(join(context.storeDirectory, "current.json"));
    assert.deepEqual(await fs.readdir(join(context.storeDirectory, "staging")), []);
  });
}

test("rejects invalid UTF-8 in an otherwise fully hash-bound body", async t => {
  const context = await setup(t);
  const value = fixture({ version: "original-v2", body: "Original" });
  const oldHash = value.rows.documents[0].blobSha256;
  const bad = Buffer.from([0xff]);
  value.blobs.delete(`blobs/${oldHash}`);
  value.blobs.set(`blobs/${hash(bad)}`, bad);
  value.rows.documents[0].blobSha256 = hash(bad);
  await assert.rejects(activateArchive(await nextPackage(context, value)), {
    code: "CONTENT_UTF8",
  });
});

for (const [label, alter] of [
  [
    "unexpected root entry",
    async context => fs.writeFile(join(context.inputDirectory, "unexpected.txt"), "Original"),
  ],
  [
    "backslash filename",
    async context => fs.writeFile(join(context.inputDirectory, "..\\outside"), "Original"),
  ],
  [
    "non-digest blob entry",
    async context => fs.writeFile(join(context.inputDirectory, "blobs", "outside"), "Original"),
  ],
  [
    "nested blob directory",
    async context => {
      const name = [...context.files.keys()].find(value => value.startsWith("blobs/"));
      await fs.unlink(join(context.inputDirectory, name));
      await fs.mkdir(join(context.inputDirectory, name));
    },
  ],
  [
    "table symlink",
    async context => {
      const destination = join(context.root, "outside.jsonl");
      await fs.copyFile(join(context.inputDirectory, "rights.jsonl"), destination);
      await fs.unlink(join(context.inputDirectory, "rights.jsonl"));
      await fs.symlink(destination, join(context.inputDirectory, "rights.jsonl"));
    },
  ],
  [
    "blob-directory symlink",
    async context => {
      const destination = join(context.root, "outside-blobs");
      await fs.rename(join(context.inputDirectory, "blobs"), destination);
      await fs.symlink(destination, join(context.inputDirectory, "blobs"));
    },
  ],
  [
    "a multiply linked regular file",
    async context =>
      fs.link(
        join(context.inputDirectory, "rights.jsonl"),
        join(context.root, "outside-hardlink.jsonl")
      ),
  ],
]) {
  test(`filesystem admission rejects ${label}`, async t => {
    const context = await setup(t);
    await alter(context);
    await assert.rejects(activateArchive(context), ArchiveImportError);
    await absent(join(context.storeDirectory, "current.json"));
    assert.deepEqual(await fs.readdir(join(context.storeDirectory, "staging")), []);
    assert.deepEqual(await fs.readdir(join(context.storeDirectory, "versions")), []);
  });
}

test("neither input roots, root ancestors nor managed store directories may be symlinks", async t => {
  const context = await setup(t);
  const alias = join(context.root, "alias");
  await fs.symlink(context.inputDirectory, alias);
  await assert.rejects(activateArchive({ ...context, inputDirectory: alias }), ArchiveImportError);
  const parentAlias = join(context.root, "parent-alias");
  await fs.symlink(context.root, parentAlias);
  await assert.rejects(
    activateArchive({ ...context, inputDirectory: join(parentAlias, "input") }),
    ArchiveImportError
  );
  const storeAlias = join(context.root, "store-alias");
  await fs.symlink(context.storeDirectory, storeAlias);
  await assert.rejects(
    activateArchive({ ...context, storeDirectory: storeAlias }),
    ArchiveImportError
  );
  const outside = join(context.root, "outside-versions");
  await fs.mkdir(outside, { mode: 0o700 });
  await fs.symlink(outside, join(context.storeDirectory, "versions"));
  await assert.rejects(activateArchive(context), ArchiveImportError);
  assert.deepEqual(await fs.readdir(outside), []);
});

test("requires an owned private store and rejects unrelated files", async t => {
  const context = await setup(t);
  await fs.chmod(context.storeDirectory, 0o755);
  await assert.rejects(activateArchive(context), { code: "STORE_NOT_PRIVATE" });
  await fs.chmod(context.storeDirectory, 0o700);
  const sentinel = join(context.storeDirectory, "unrelated.txt");
  await fs.writeFile(sentinel, "Leave this file alone");
  await assert.rejects(activateArchive(context), { code: "UNEXPECTED_STORE_PATH" });
  assert.equal(await fs.readFile(sentinel, "utf8"), "Leave this file alone");
});

test("refuses to stage incoming content anywhere in the application checkout", async t => {
  const context = await setup(t);
  const storeDirectory = await fs.mkdtemp(
    join(fileURLToPath(new URL("..", import.meta.url)), ".import-store-test-")
  );
  t.after(() => fs.rm(storeDirectory, { recursive: true, force: true }));
  await assert.rejects(activateArchive({ ...context, storeDirectory }), {
    code: "STORE_IN_APPLICATION_TREE",
  });
  await assert.rejects(readCurrentArchive({ storeDirectory }), {
    code: "STORE_IN_APPLICATION_TREE",
  });
  assert.deepEqual(await fs.readdir(storeDirectory), []);
});

test("rejects identical or nested source and destination roots", async t => {
  const context = await setup(t);
  await assert.rejects(activateArchive({ ...context, storeDirectory: context.inputDirectory }), {
    code: "ROOTS_OVERLAP",
  });
  const nestedStore = join(context.inputDirectory, "nested-store");
  await fs.mkdir(nestedStore, { mode: 0o700 });
  await assert.rejects(activateArchive({ ...context, storeDirectory: nestedStore }), {
    code: "ROOTS_OVERLAP",
  });
  const nestedInput = join(context.storeDirectory, "nested-input");
  await writePackage(nestedInput, context.files);
  await assert.rejects(activateArchive({ ...context, inputDirectory: nestedInput }), {
    code: "ROOTS_OVERLAP",
  });
});

test("a held writer lock is preserved and concurrent writers produce only one complete version", async t => {
  const context = await setup(t);
  await fs.writeFile(join(context.storeDirectory, ".activation.lock"), "Existing writer", {
    mode: 0o600,
  });
  await assert.rejects(activateArchive(context), { code: "STORE_LOCKED" });
  assert.equal(
    await fs.readFile(join(context.storeDirectory, ".activation.lock"), "utf8"),
    "Existing writer"
  );
  await fs.unlink(join(context.storeDirectory, ".activation.lock"));
  const results = await Promise.allSettled([activateArchive(context), activateArchive(context)]);
  assert.equal(results.filter(value => value.status === "fulfilled").length, 1);
  assert.equal(results.find(value => value.status === "rejected").reason.code, "STORE_LOCKED");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, context.pin.manifestSha256);
});

for (const [limits, code] of [
  [{ maxFiles: 2 }, "FILE_COUNT_LIMIT"],
  [{ maxFileBytes: 1 }, "FILE_SIZE_LIMIT"],
  [{ maxTotalBytes: 32 }, "PACKAGE_LIMIT"],
  [{ maxBodyBytes: 1 }, "CONTENT_SIZE_LIMIT"],
  [{ maxFiles: 100_001 }, "INVALID_LIMITS"],
  [{ maxBodyBytes: NaN }, "INVALID_LIMITS"],
  [{ unknown: 1 }, "INVALID_LIMITS"],
  [{ constructor: 1 }, "INVALID_LIMITS"],
]) {
  test(`resource limits fail closed: ${JSON.stringify(limits)}`, async t => {
    const context = await setup(t);
    await assert.rejects(activateArchive({ ...context, limits }), { code });
    await absent(join(context.storeDirectory, "current.json"));
  });
}

test("copies the independent caller pin before asynchronous I/O", async t => {
  const context = await setup(t);
  const expected = { ...context.pin };
  const operation = activateArchive(context);
  context.pin.manifestSha256 = "0".repeat(64);
  context.pin.datasetVersion = "mutated";
  await operation;
  assert.deepEqual((await readCurrentArchive(context)).pin, expected);
});

test("requires an explicit valid public pin and has a null read for a new empty store", async t => {
  const context = await setup(t);
  assert.equal(await readCurrentArchive(context), null);
  for (const pin of [
    undefined,
    { ...context.pin, audience: "private" },
    { ...context.pin, manifestSha256: "../outside" },
  ]) {
    await assert.rejects(activateArchive({ ...context, pin }), { code: "INVALID_PIN" });
  }
  assert.deepEqual(await fs.readdir(context.storeDirectory), []);
});

test("detects file mutation during bounded reading before any activation", async t => {
  const context = await setup(t);
  const originalOpen = fs.open.bind(fs);
  let changed = false;
  t.mock.method(fs, "open", async (...args) => {
    const handle = await originalOpen(...args);
    if (!changed && String(args[0]).endsWith("/manifest.json")) {
      const read = handle.read.bind(handle);
      handle.read = async (...readArgs) => {
        const result = await read(...readArgs);
        if (!changed) {
          changed = true;
          await fs.appendFile(join(context.inputDirectory, "manifest.json"), " ");
        }
        return result;
      };
    }
    return handle;
  });
  await assert.rejects(activateArchive(context), { code: "INPUT_CHANGED" });
  assert.equal(changed, true);
  await absent(join(context.storeDirectory, "current.json"));
});

test("a rename error with old A still observed is uncertain, and complete orphan B can be retried", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
  const next = await nextPackage(context);
  const rename = fs.rename.bind(fs);
  const fault = t.mock.method(fs, "rename", async (source, destination) => {
    if (String(destination).endsWith("/current.json"))
      throw Object.assign(new Error("Original synthetic write fault"), { code: "EIO" });
    return rename(source, destination);
  });
  const outcome = await activateArchive(next);
  assert.equal(outcome.status, "COMMIT_OUTCOME_UNKNOWN");
  assert.equal(outcome.durability, "UNKNOWN_COMMIT_RESULT");
  assert.equal(outcome.currentObservation, "PREVIOUS_REVALIDATED");
  assert.equal(outcome.writeBarrier, "RETAINED_FOR_RECOVERY");
  fault.mock.restore();
  assert.deepEqual(await fs.readFile(join(context.storeDirectory, "current.json")), pointer);
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, context.pin.manifestSha256);
  await assert.rejects(activateArchive(next), { code: "STORE_LOCKED" });
  // Explicit simulated operator recovery after checking this known fault.
  await fs.unlink(join(context.storeDirectory, ".activation.lock"));
  await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
  assert.ok(
    (await fs.readdir(join(context.storeDirectory, "versions"))).includes(next.pin.manifestSha256)
  );
  assert.equal((await activateArchive(next)).status, "ACTIVATED");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, next.pin.manifestSha256);
});

test("a successful pointer rename followed by a lost-response error is revalidated as committed", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const next = await nextPackage(context);
  const originalRename = fs.rename.bind(fs);
  const fault = t.mock.method(fs, "rename", async (...args) => {
    const result = await originalRename(...args);
    if (String(args[1]).endsWith("/current.json"))
      throw Object.assign(new Error("Original lost-response fault"), { code: "EIO" });
    return result;
  });
  const result = await activateArchive(next);
  fault.mock.restore();
  assert.equal(result.status, "ACTIVATED");
  assert.equal(result.durability, "UNKNOWN_AFTER_COMMIT");
  assert.equal(result.currentObservation, "CANDIDATE_REVALIDATED");
  assert.equal(result.cleanupStatus, "COMPLETE");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, next.pin.manifestSha256);
  const report = JSON.parse(
    await fs.readFile(join(context.storeDirectory, result.reportPath), "utf8")
  );
  assert.equal(report.status, "ACTIVATED");
  assert.equal(report.code, "COMMIT_RENAME_ERROR");
  assert.deepEqual(await fs.readdir(join(context.storeDirectory, "staging")), []);
});

test("lost rename response plus unreadable current remains explicitly unknown rather than rejected", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const next = await nextPackage(context);
  const originalRename = fs.rename.bind(fs);
  const originalOpen = fs.open.bind(fs);
  let afterRename = false;
  const renameFault = t.mock.method(fs, "rename", async (...args) => {
    const result = await originalRename(...args);
    if (String(args[1]).endsWith("/current.json")) {
      afterRename = true;
      throw Object.assign(new Error("Original lost-response fault"), { code: "EIO" });
    }
    return result;
  });
  const readFault = t.mock.method(fs, "open", async (...args) => {
    if (afterRename && String(args[0]).endsWith("/current.json"))
      throw Object.assign(new Error("Original current read fault"), { code: "EIO" });
    return originalOpen(...args);
  });
  const result = await activateArchive(next);
  renameFault.mock.restore();
  readFault.mock.restore();
  assert.equal(result.status, "COMMIT_OUTCOME_UNKNOWN");
  assert.equal(result.durability, "UNKNOWN_COMMIT_RESULT");
  assert.equal(result.currentObservation, "UNREADABLE");
  assert.equal(result.cleanupStatus, "COMPLETE");
  assert.equal(result.writeBarrier, "RETAINED_FOR_RECOVERY");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, next.pin.manifestSha256);
  await assert.rejects(activateArchive(next), { code: "STORE_LOCKED" });
  const report = JSON.parse(
    await fs.readFile(join(context.storeDirectory, result.reportPath), "utf8")
  );
  assert.equal(report.status, "COMMIT_OUTCOME_UNKNOWN");
  assert.deepEqual(await fs.readdir(join(context.storeDirectory, "staging")), []);
});

test("first activation with a rename error and no observed current also has an unknown outcome", async t => {
  const context = await setup(t);
  const rename = fs.rename.bind(fs);
  const fault = t.mock.method(fs, "rename", async (...args) => {
    if (String(args[1]).endsWith("/current.json"))
      throw Object.assign(new Error("Original first activation rename fault"), { code: "EIO" });
    return rename(...args);
  });
  const result = await activateArchive(context);
  fault.mock.restore();
  assert.equal(result.status, "COMMIT_OUTCOME_UNKNOWN");
  assert.equal(result.currentObservation, "NO_CURRENT_OBSERVED");
  assert.equal(result.writeBarrier, "RETAINED_FOR_RECOVERY");
  assert.equal(await readCurrentArchive(context), null);
  await assert.rejects(activateArchive(context), { code: "STORE_LOCKED" });
  // Explicit simulated recovery; the importer does not remove an unknown lock.
  await fs.unlink(join(context.storeDirectory, ".activation.lock"));
  assert.equal((await activateArchive(context)).status, "ACTIVATED");
});

for (const method of ["writeFile", "sync"]) {
  test(`pending pointer ${method} failure removes the file already created by this attempt`, async t => {
    const context = await setup(t);
    await activateArchive(context);
    const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
    const next = await nextPackage(context);
    const originalOpen = fs.open.bind(fs);
    let injected = false;
    const fault = t.mock.method(fs, "open", async (...args) => {
      const handle = await originalOpen(...args);
      if (String(args[0]).endsWith(".current.json")) {
        handle[method] = async () => {
          injected = true;
          throw Object.assign(new Error("Original pending pointer fault"), { code: "EIO" });
        };
      }
      return handle;
    });
    await assert.rejects(activateArchive(next), error => {
      assert.equal(error.code, "FILESYSTEM_OR_PARSER_ERROR");
      assert.equal(error.cleanupStatus, "COMPLETE");
      return true;
    });
    fault.mock.restore();
    assert.equal(injected, true);
    await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
    assert.equal((await activateArchive(next)).status, "ACTIVATED");
    assert.equal((await readCurrentArchive(context)).pin.manifestSha256, next.pin.manifestSha256);
  });
}

test("a post-commit directory-sync fault reports committed uncertainty, never a false rollback", async t => {
  const context = await setup(t);
  const originalOpen = fs.open.bind(fs);
  const originalRename = fs.rename.bind(fs);
  let committed = false;
  t.mock.method(fs, "rename", async (...args) => {
    const result = await originalRename(...args);
    if (String(args[1]).endsWith("/current.json")) committed = true;
    return result;
  });
  t.mock.method(fs, "open", async (...args) => {
    const handle = await originalOpen(...args);
    const sync = handle.sync.bind(handle);
    handle.sync = async () => {
      if (committed)
        throw Object.assign(new Error("Original synthetic sync fault"), { code: "EIO" });
      return sync();
    };
    return handle;
  });
  const result = await activateArchive(context);
  assert.equal(result.status, "ACTIVATED");
  assert.equal(result.durability, "UNKNOWN_AFTER_COMMIT");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, context.pin.manifestSha256);
});

test("a cleanup fault retains the actual committed result and reports incomplete cleanup", async t => {
  const context = await setup(t);
  const unlink = fs.unlink.bind(fs);
  t.mock.method(fs, "unlink", async path => {
    if (String(path).endsWith("/.activation.lock"))
      throw Object.assign(new Error("Original cleanup fault"), { code: "EIO" });
    return unlink(path);
  });
  const result = await activateArchive(context);
  assert.equal(result.status, "ACTIVATED");
  assert.equal(result.cleanupStatus, "INCOMPLETE");
  assert.equal((await readCurrentArchive(context)).pin.manifestSha256, context.pin.manifestSha256);
  assert.ok(await fs.readFile(join(context.storeDirectory, ".activation.lock")));
});

test("revalidates current catalog and raw bytes before exposing metadata or replacing a pointer", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
  const catalog = join(
    context.storeDirectory,
    "versions",
    context.pin.manifestSha256,
    "catalog.json"
  );
  const original = await fs.readFile(catalog);
  await fs.appendFile(catalog, " ");
  await assert.rejects(readCurrentArchive(context), { code: "VERSION_INTEGRITY" });
  await assert.rejects(activateArchive(await nextPackage(context)), { code: "VERSION_INTEGRITY" });
  assert.deepEqual(await fs.readFile(join(context.storeDirectory, "current.json")), pointer);
  await fs.writeFile(catalog, original);
  const blob = [...context.files.keys()].find(name => name.startsWith("blobs/"));
  await fs.appendFile(
    join(context.storeDirectory, "versions", context.pin.manifestSha256, "package", blob),
    " "
  );
  await assert.rejects(readCurrentArchive(context), { code: "CONTRACT_REJECTED" });
});

test("current pointers and candidate version directories cannot redirect reads through symlinks", async t => {
  const context = await setup(t);
  await activateArchive(context);
  const next = await nextPackage(context);
  const pointer = await fs.readFile(join(context.storeDirectory, "current.json"));
  const outside = join(context.root, "outside-candidate");
  await fs.mkdir(outside, { mode: 0o700 });
  await fs.symlink(outside, join(context.storeDirectory, "versions", next.pin.manifestSha256));
  await assert.rejects(activateArchive(next), ArchiveImportError);
  await unchanged(context.storeDirectory, pointer, context.pin.manifestSha256);
  assert.deepEqual(await fs.readdir(outside), []);
  const outsidePointer = join(context.root, "outside-current.json");
  await fs.rename(join(context.storeDirectory, "current.json"), outsidePointer);
  await fs.symlink(outsidePointer, join(context.storeDirectory, "current.json"));
  await assert.rejects(readCurrentArchive(context), ArchiveImportError);
  await assert.rejects(activateArchive(context), ArchiveImportError);
  assert.deepEqual(await fs.readFile(outsidePointer), pointer);
  assert.equal(
    (await fs.lstat(join(context.storeDirectory, "current.json"))).isSymbolicLink(),
    true
  );
});

test("CLI runs the same importer with an independent explicit pin and reports failures as sanitized JSON", async t => {
  const context = await setup(t);
  const args = [
    script,
    "--input",
    context.inputDirectory,
    "--store",
    context.storeDirectory,
    "--manifest-sha256",
    context.pin.manifestSha256,
    "--dataset-version",
    context.pin.datasetVersion,
    "--audience",
    "public",
  ];
  const result = await exec(process.execPath, args);
  assert.equal(JSON.parse(result.stdout).status, "ACTIVATED");
  assert.equal(result.stderr, "");
  await assert.rejects(exec(process.execPath, args.slice(0, -2)), error => {
    assert.equal(error.code, 1);
    assert.equal(error.stdout, "");
    assert.equal(JSON.parse(error.stderr).code, "CLI_ARGUMENTS");
    assert.ok(!error.stderr.includes(context.root));
    return true;
  });
});

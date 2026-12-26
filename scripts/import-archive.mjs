import fs from "node:fs/promises";
import { constants } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { ArchiveContractError, validateArchiveExchange } from "../src/lib/archive-adapter.ts";

const TABLES = [
  "rights",
  "categories",
  "knowledge_points",
  "documents",
  "assets",
  "questions",
  "occurrences",
];
const ROOT_FILES = new Set(["manifest.json", ...TABLES.map(name => `${name}.jsonl`)]);
const HASH = /^[a-f0-9]{64}$/;
const PROFILE = "inert-text-v1";
const APPLICATION_ROOT = fileURLToPath(new URL("..", import.meta.url));
const DEFAULT_LIMITS = Object.freeze({
  maxFiles: 100_000,
  maxTotalBytes: 128 * 1024 * 1024,
  maxFileBytes: 16 * 1024 * 1024,
  maxBodyBytes: 4 * 1024 * 1024,
});
const jsonBytes = value => Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const at = (directory, name = "") => `/proc/self/fd/${directory.fd}${name ? `/${name}` : ""}`;
const identity = stat => `${stat.dev}:${stat.ino}`;

export class ArchiveImportError extends Error {
  constructor(code, validationCode = null) {
    super(code);
    this.name = "ArchiveImportError";
    this.code = code;
    this.validationCode = validationCode;
    this.reportPath = null;
    this.cleanupStatus = "COMPLETE";
  }
}

function reject(code) {
  throw new ArchiveImportError(code);
}
function normalizeError(error) {
  if (error instanceof ArchiveImportError) return error;
  if (error instanceof ArchiveContractError)
    return new ArchiveImportError("CONTRACT_REJECTED", error.code);
  return new ArchiveImportError("FILESYSTEM_OR_PARSER_ERROR");
}
function limitsFor(overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
    reject("INVALID_LIMITS");
  const result = { ...DEFAULT_LIMITS };
  for (const [key, value] of Object.entries(overrides)) {
    if (
      !Object.hasOwn(DEFAULT_LIMITS, key) ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > DEFAULT_LIMITS[key]
    )
      reject("INVALID_LIMITS");
    result[key] = value;
  }
  return result;
}
function privateDirectory(stat) {
  if (!stat.isDirectory() || stat.uid !== BigInt(process.geteuid()) || (stat.mode & 0o077n) !== 0n)
    reject("STORE_NOT_PRIVATE");
}
async function openDirectory(path) {
  return fs.open(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
}
// Anchor every root component. Linux /proc permits descriptor-relative operations
// without re-resolving mutable parents. Only fixed package paths are admitted.
async function openRoot(path, privateRoot = false) {
  if (process.platform !== "linux") reject("UNSUPPORTED_PLATFORM");
  if (typeof path !== "string" || !path.startsWith(sep) || path.includes("\0"))
    reject("INVALID_ROOT");
  const names = path.split(sep).filter(Boolean);
  if (names.some(name => name === "." || name === "..")) reject("INVALID_ROOT");
  let directory = await openDirectory("/");
  const ancestors = [identity(await directory.stat({ bigint: true }))];
  try {
    for (const name of names) {
      const next = await openDirectory(at(directory, name));
      await directory.close();
      directory = next;
      ancestors.push(identity(await directory.stat({ bigint: true })));
    }
    if (privateRoot) privateDirectory(await directory.stat({ bigint: true }));
    return { directory, ancestors };
  } catch (error) {
    await directory.close();
    throw error;
  }
}
async function namesIn(directory, limit = DEFAULT_LIMITS.maxFiles) {
  const names = [];
  for await (const entry of await fs.opendir(at(directory))) {
    if (names.length >= limit) reject("FILE_COUNT_LIMIT");
    names.push(entry.name);
  }
  return names.sort();
}
async function openStoreRoot(path) {
  const store = await openRoot(path, true);
  let application;
  try {
    application = await openRoot(APPLICATION_ROOT);
    if (store.ancestors.includes(application.ancestors.at(-1))) reject("STORE_IN_APPLICATION_TREE");
    return store;
  } catch (error) {
    await store.directory.close();
    throw error;
  } finally {
    if (application) await application.directory.close();
  }
}
async function readFile(directory, name, maximum, budget) {
  const handle = await fs.open(
    at(directory, name),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
  );
  try {
    const before = await handle.stat({ bigint: true });
    if (!before.isFile() || before.nlink !== 1n) reject("NOT_SINGLE_REGULAR_FILE");
    if (before.size > BigInt(maximum)) reject("FILE_SIZE_LIMIT");
    const size = Number(before.size);
    if (budget && (budget.bytes + size > budget.limit || ++budget.files > budget.maxFiles))
      reject("PACKAGE_LIMIT");
    const raw = Buffer.alloc(size);
    let offset = 0;
    while (offset < size) {
      const { bytesRead } = await handle.read(raw, offset, size - offset, offset);
      if (!bytesRead) reject("INPUT_CHANGED");
      offset += bytesRead;
    }
    const extra = await handle.read(Buffer.alloc(1), 0, 1, size);
    const after = await handle.stat({ bigint: true });
    if (
      extra.bytesRead ||
      ["dev", "ino", "size", "mtimeNs", "ctimeNs", "nlink"].some(key => before[key] !== after[key])
    )
      reject("INPUT_CHANGED");
    if (budget) budget.bytes += size;
    return raw;
  } finally {
    await handle.close();
  }
}
async function loadPackage(directory, limits) {
  const files = new Map();
  const budget = { bytes: 0, files: 0, limit: limits.maxTotalBytes, maxFiles: limits.maxFiles };
  for (const name of await namesIn(directory, limits.maxFiles + 1)) {
    if (name === "blobs") {
      const blobs = await openDirectory(at(directory, name));
      try {
        for (const hash of await namesIn(blobs, limits.maxFiles)) {
          if (!HASH.test(hash)) reject("UNEXPECTED_PACKAGE_PATH");
          files.set(`blobs/${hash}`, await readFile(blobs, hash, limits.maxFileBytes, budget));
        }
      } finally {
        await blobs.close();
      }
    } else {
      if (!ROOT_FILES.has(name)) reject("UNEXPECTED_PACKAGE_PATH");
      const maximum = Math.min(
        limits.maxFileBytes,
        name === "manifest.json" ? 64 * 1024 : limits.maxFileBytes
      );
      files.set(name, await readFile(directory, name, maximum, budget));
    }
  }
  return files;
}

let markdownParser;
async function parseMarkdown(text) {
  // Obtain the existing dependency's Unified parser through its public plugin
  // context. Only an owned empty string is rendered to initialize that context.
  // Incoming text reaches parse(), never render(), MDX or the export degrader.
  markdownParser ??= (async () => {
    let parse;
    const renderer = await createMarkdownProcessor({
      syntaxHighlight: false,
      smartypants: false,
      gfm: false,
      remarkPlugins: [
        function archiveParserContext() {
          parse = value => this.parse(value);
        },
      ],
    });
    await renderer.render("");
    if (!parse) reject("PARSER_UNAVAILABLE");
    return parse;
  })();
  return (await markdownParser)(text);
}
function allowedLink(value) {
  if (value.startsWith("#")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
async function checkContent(files, limits) {
  const checked = new Set();
  for (const table of ["documents", "assets"]) {
    // These exact owned bytes already passed strict F005 JSON and rights checks.
    const rows = files
      .get(`${table}.jsonl`)
      .toString("utf8")
      .split("\n")
      .filter(Boolean)
      .map(line => JSON.parse(line));
    for (const row of rows) {
      if (row.delivery !== "included") continue;
      if (!["text/plain", "text/markdown"].includes(row.mediaType))
        reject("UNSUPPORTED_CONTENT_TYPE");
      if (checked.has(row.blobSha256)) continue;
      const raw = files.get(`blobs/${row.blobSha256}`);
      if (raw.length > limits.maxBodyBytes) reject("CONTENT_SIZE_LIMIT");
      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw);
      } catch {
        reject("CONTENT_UTF8");
      }
      if (/^[\uFEFF]|[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(text))
        reject("CONTENT_CONTROL_CHARACTER");
      if (/^---(?:\r?\n|$)/.test(text)) reject("CONTENT_FRONTMATTER");
      const pending = [await parseMarkdown(text)];
      let nodes = 0;
      while (pending.length) {
        if (++nodes > 250_000) reject("CONTENT_NODE_LIMIT");
        const node = pending.pop();
        if (node.type === "html") reject("CONTENT_MARKUP");
        if (node.type === "image" || node.type === "imageReference") reject("CONTENT_EMBED");
        if ((node.type === "link" || node.type === "definition") && !allowedLink(node.url))
          reject("CONTENT_LINK");
        if (node.type === "text") {
          // Include incomplete JSX that CommonMark correctly classifies as text.
          // Code/inlineCode nodes stay inert examples, with no MDX evaluation.
          if (/<(?:[\p{L}_:!?/]|>)/u.test(node.value)) reject("CONTENT_MARKUP");
          if (/^\s*(?:import|export)\s/m.test(node.value)) reject("CONTENT_MODULE");
        }
        if (node.children) for (const child of node.children) pending.push(child);
      }
      checked.add(row.blobSha256);
    }
  }
}
async function validate(files, pin, limits) {
  const catalog = validateArchiveExchange(files, pin);
  await checkContent(files, limits);
  return { catalog, catalogBytes: jsonBytes(catalog) };
}

async function writeFile(directory, name, bytes, onCreated = () => {}) {
  const handle = await fs.open(
    at(directory, name),
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    0o600
  );
  try {
    // Ownership begins when O_EXCL succeeds, even if writing or syncing fails.
    onCreated();
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}
async function childDirectory(directory, name, create = false) {
  if (create) {
    try {
      await fs.mkdir(at(directory, name), { mode: 0o700 });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  const child = await openDirectory(at(directory, name));
  try {
    privateDirectory(await child.stat({ bigint: true }));
  } catch (error) {
    await child.close();
    throw error;
  }
  return child;
}
async function storeDirectories(directory, create) {
  const allowed = new Set([
    "versions",
    "staging",
    "rejections",
    "history",
    "current.json",
    ".activation.lock",
  ]);
  if ((await namesIn(directory)).some(name => !allowed.has(name))) reject("UNEXPECTED_STORE_PATH");
  const result = {};
  try {
    for (const name of ["versions", "staging", "rejections", "history"])
      result[name] = await childDirectory(directory, name, create);
    return result;
  } catch (error) {
    await Promise.all(Object.values(result).map(handle => handle.close()));
    throw error;
  }
}
function pointerFor(pin, catalogBytes) {
  return {
    schemaVersion: 1,
    audience: "public",
    datasetVersion: pin.datasetVersion,
    manifestSha256: pin.manifestSha256,
    catalogSha256: sha256(catalogBytes),
    contentProfile: PROFILE,
  };
}
async function readVersion(versions, pin, limits) {
  const version = await childDirectory(versions, pin.manifestSha256);
  try {
    if ((await namesIn(version)).join("\0") !== "catalog.json\0package")
      reject("VERSION_INTEGRITY");
    const packageDirectory = await childDirectory(version, "package");
    let files;
    try {
      files = await loadPackage(packageDirectory, limits);
    } finally {
      await packageDirectory.close();
    }
    const validated = await validate(files, pin, limits);
    const rawCatalog = await readFile(version, "catalog.json", DEFAULT_LIMITS.maxTotalBytes);
    if (!rawCatalog.equals(validated.catalogBytes)) reject("VERSION_INTEGRITY");
    return { ...validated, files };
  } finally {
    await version.close();
  }
}
async function currentVersion(store, versions, limits) {
  let raw;
  try {
    raw = await readFile(store, "current.json", 4096);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  let pointer;
  try {
    pointer = JSON.parse(raw.toString("utf8"));
  } catch {
    reject("CURRENT_INTEGRITY");
  }
  if (
    !pointer ||
    !HASH.test(pointer.manifestSha256 ?? "") ||
    !HASH.test(pointer.catalogSha256 ?? "")
  )
    reject("CURRENT_INTEGRITY");
  const pin = {
    manifestSha256: pointer.manifestSha256,
    datasetVersion: pointer.datasetVersion,
    audience: "public",
  };
  const version = await readVersion(versions, pin, limits);
  if (!raw.equals(jsonBytes(pointerFor(pin, version.catalogBytes)))) reject("CURRENT_INTEGRITY");
  return { pin, catalog: version.catalog, raw, files: version.files };
}

async function readCurrentSnapshot(
  { storeDirectory, limits: overrides } = {},
  includePackage = false
) {
  let root, directories;
  try {
    root = await openStoreRoot(storeDirectory);
    if (!(await namesIn(root.directory)).length) return null;
    directories = await storeDirectories(root.directory, false);
    const current = await currentVersion(
      root.directory,
      directories.versions,
      limitsFor(overrides)
    );
    return current
      ? {
          pin: current.pin,
          catalog: current.catalog,
          ...(includePackage ? { files: current.files } : {}),
        }
      : null;
  } catch (error) {
    throw normalizeError(error);
  } finally {
    if (directories) await Promise.all(Object.values(directories).map(handle => handle.close()));
    if (root) await root.directory.close();
  }
}

/** Read one immutable, revalidated metadata version. No body or URL is fetched. */
export async function readCurrentArchive(options = {}) {
  const current = await readCurrentSnapshot(options);
  return current ? { pin: current.pin, catalog: current.catalog } : null;
}

/** Server/build-only F009 input. Returns an owned, revalidated public package
 * from the same observed current version. Does not activate, fetch or render.
 * Consumers must still check parse rights and their own rendering profile.
 */
export async function readCurrentArchivePackage(options = {}) {
  return readCurrentSnapshot(options, true);
}

/** Linux-only, offline public-package staging with an atomic pointer commit. */
export async function activateArchive({
  inputDirectory,
  storeDirectory,
  pin: requestedPin,
  limits: overrides,
} = {}) {
  const attemptId = randomUUID();
  let input, store, directories, lock, stage, packageDirectory, limits, previous, pointerBytes;
  let staged = false,
    moved = false,
    pointerTemporary = false,
    pointerRenameAttempted = false,
    retainLock = false,
    committed = false;
  let receipt, failure;
  try {
    // Detach the caller's mutable pin before the first asynchronous operation.
    const pin = Object.freeze({
      manifestSha256: requestedPin?.manifestSha256,
      datasetVersion: requestedPin?.datasetVersion,
      audience: requestedPin?.audience,
    });
    if (
      typeof pin.manifestSha256 !== "string" ||
      !HASH.test(pin.manifestSha256) ||
      typeof pin.datasetVersion !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(pin.datasetVersion) ||
      pin.audience !== "public"
    )
      reject("INVALID_PIN");
    limits = limitsFor(overrides);
    input = await openRoot(inputDirectory);
    store = await openStoreRoot(storeDirectory);
    if (
      input.ancestors.includes(store.ancestors.at(-1)) ||
      store.ancestors.includes(input.ancestors.at(-1))
    )
      reject("ROOTS_OVERLAP");
    directories = await storeDirectories(store.directory, true);
    try {
      lock = await fs.open(
        at(store.directory, ".activation.lock"),
        constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
        0o600
      );
    } catch (error) {
      if (error.code === "EEXIST") reject("STORE_LOCKED");
      throw error;
    }
    await lock.writeFile(jsonBytes({ attemptId, pid: process.pid }));
    await lock.sync();
    previous = await currentVersion(store.directory, directories.versions, limits);
    // Remember the observed active version before attempting another commit.
    // A complete orphan left by a pre-commit fault is retryable; a version
    // actually superseded by a later activation remains blocked.
    if (previous) {
      const name = `${previous.pin.manifestSha256}.json`;
      let remembered;
      try {
        remembered = await readFile(directories.history, name, 4096);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (remembered && !remembered.equals(previous.raw)) reject("HISTORY_INTEGRITY");
      if (!remembered) {
        await writeFile(directories.history, name, previous.raw);
        await directories.history.sync();
      }
    }
    await fs.mkdir(at(directories.staging, attemptId), { mode: 0o700 });
    staged = true;
    stage = await childDirectory(directories.staging, attemptId);
    packageDirectory = await childDirectory(stage, "package", true);
    const source = await loadPackage(input.directory, limits);
    let blobs;
    try {
      for (const [name, bytes] of source) {
        if (name.startsWith("blobs/")) {
          blobs ??= await childDirectory(packageDirectory, "blobs", true);
          await writeFile(blobs, name.slice(6), bytes);
        } else await writeFile(packageDirectory, name, bytes);
      }
      if (blobs) await blobs.sync();
    } finally {
      if (blobs) await blobs.close();
    }
    await packageDirectory.sync();
    source.clear();
    // Validate the actual staged files, not just the input buffers.
    const files = await loadPackage(packageDirectory, limits);
    const { catalogBytes } = await validate(files, pin, limits);
    await writeFile(stage, "catalog.json", catalogBytes);
    await stage.sync();
    const pointer = pointerFor(pin, catalogBytes);
    receipt = {
      status: "ACTIVATED",
      durability: "SYNCED",
      cleanupStatus: "COMPLETE",
      manifestSha256: pin.manifestSha256,
      datasetVersion: pin.datasetVersion,
      catalogSha256: pointer.catalogSha256,
      previousManifestSha256: previous?.pin.manifestSha256 ?? null,
      files: files.size,
      bytes: [...files.values()].reduce((sum, value) => sum + value.length, 0),
      contentProfile: PROFILE,
    };
    const names = await namesIn(directories.versions);
    if (names.includes(pin.manifestSha256)) {
      const existing = await readVersion(directories.versions, pin, limits);
      if (
        existing.files.size !== files.size ||
        [...files].some(([name, bytes]) => !existing.files.get(name)?.equals(bytes))
      )
        reject("VERSION_INTEGRITY");
    } else {
      await fs.rename(
        at(directories.staging, attemptId),
        at(directories.versions, pin.manifestSha256)
      );
      moved = true;
      await directories.versions.sync();
      await directories.staging.sync();
    }
    if (previous?.pin.manifestSha256 === pin.manifestSha256) {
      receipt.status = "UNCHANGED";
      return receipt;
    }
    // F039 owns historical rollback/revocation policy. This forward importer
    // cannot silently reactivate an older stored version.
    if ((await namesIn(directories.history)).includes(`${pin.manifestSha256}.json`))
      reject("HISTORICAL_ACTIVATION_REQUIRES_REVIEW");
    pointerBytes = jsonBytes(pointer);
    await writeFile(directories.staging, `${attemptId}.current.json`, pointerBytes, () => {
      pointerTemporary = true;
    });
    pointerRenameAttempted = true;
    await fs.rename(
      at(directories.staging, `${attemptId}.current.json`),
      at(store.directory, "current.json")
    );
    pointerTemporary = false;
    committed = true;
    // Rename is the commit point. A later durability failure must not be
    // reported as a rejected import with an unchanged pointer.
    try {
      await store.directory.sync();
      await directories.staging.sync();
    } catch {
      receipt.durability = "UNKNOWN_AFTER_COMMIT";
    }
    return receipt;
  } catch (error) {
    if (pointerRenameAttempted && !committed) {
      // A rename error is not proof of non-commit (for example, a lost backend
      // response). Keep the lock and revalidate actual current state. Even an
      // observed old value is not promoted into a guaranteed rollback claim.
      receipt.status = "COMMIT_OUTCOME_UNKNOWN";
      receipt.durability = "UNKNOWN_COMMIT_RESULT";
      receipt.currentObservation = "UNREADABLE";
      try {
        const current = await currentVersion(store.directory, directories.versions, limits);
        if (current?.raw.equals(pointerBytes)) {
          committed = true;
          receipt.status = "ACTIVATED";
          receipt.durability = "UNKNOWN_AFTER_COMMIT";
          receipt.currentObservation = "CANDIDATE_REVALIDATED";
        } else if (!current) receipt.currentObservation = "NO_CURRENT_OBSERVED";
        else if (previous?.raw.equals(current.raw))
          receipt.currentObservation = "PREVIOUS_REVALIDATED";
        else receipt.currentObservation = "OTHER_REVALIDATED";
      } catch {
        /* Preserve the explicit unknown result if revalidation fails. */
      }
      retainLock = receipt.status === "COMMIT_OUTCOME_UNKNOWN";
      if (retainLock) receipt.writeBarrier = "RETAINED_FOR_RECOVERY";
      const name = `${attemptId}.json`;
      try {
        await writeFile(
          directories.rejections,
          name,
          jsonBytes({
            schemaVersion: 1,
            attemptId,
            status: receipt.status,
            code: "COMMIT_RENAME_ERROR",
            currentObservation: receipt.currentObservation,
            writeBarrier: receipt.writeBarrier ?? null,
            recordedAt: new Date().toISOString(),
          })
        );
        await directories.rejections.sync();
        receipt.reportPath = `rejections/${name}`;
      } catch {
        /* Reporting cannot resolve an uncertain commit outcome. */
      }
      return receipt;
    }
    if (committed) {
      receipt.durability = "UNKNOWN_AFTER_COMMIT";
      return receipt;
    }
    failure = normalizeError(error);
    if (directories?.rejections && lock) {
      const name = `${attemptId}.json`;
      try {
        await writeFile(
          directories.rejections,
          name,
          jsonBytes({
            schemaVersion: 1,
            attemptId,
            status: "REJECTED",
            code: failure.code,
            validationCode: failure.validationCode,
            recordedAt: new Date().toISOString(),
          })
        );
        await directories.rejections.sync();
        failure.reportPath = `rejections/${name}`;
      } catch {
        /* Report failure does not change the original rejection. */
      }
    }
    throw failure;
  } finally {
    let cleanupFailed = false;
    const cleanup = async operation => {
      try {
        await operation();
      } catch {
        cleanupFailed = true;
      }
    };
    if (packageDirectory) await cleanup(() => packageDirectory.close());
    if (stage) await cleanup(() => stage.close());
    if (directories && staged && !moved)
      await cleanup(() =>
        fs.rm(at(directories.staging, attemptId), { recursive: true, force: true })
      );
    if (directories && pointerTemporary)
      await cleanup(async () => {
        try {
          await fs.unlink(at(directories.staging, `${attemptId}.current.json`));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      });
    if (lock) {
      await cleanup(() => lock.close());
      if (!retainLock) await cleanup(() => fs.unlink(at(store.directory, ".activation.lock")));
    }
    if (directories)
      for (const handle of Object.values(directories)) await cleanup(() => handle.close());
    if (store) await cleanup(() => store.directory.close());
    if (input) await cleanup(() => input.directory.close());
    if (cleanupFailed) (failure ?? receipt).cleanupStatus = "INCOMPLETE";
  }
}

async function main(args) {
  const values = new Map();
  const allowed = new Set([
    "--input",
    "--store",
    "--manifest-sha256",
    "--dataset-version",
    "--audience",
  ]);
  for (let index = 0; index < args.length; index += 2) {
    if (!allowed.has(args[index]) || values.has(args[index]) || !args[index + 1])
      reject("CLI_ARGUMENTS");
    values.set(args[index], args[index + 1]);
  }
  if (values.size !== allowed.size || values.get("--audience") !== "public")
    reject("CLI_ARGUMENTS");
  const result = await activateArchive({
    inputDirectory: values.get("--input"),
    storeDirectory: values.get("--store"),
    pin: {
      manifestSha256: values.get("--manifest-sha256"),
      datasetVersion: values.get("--dataset-version"),
      audience: "public",
    },
  });
  process.stdout.write(`${JSON.stringify(result)}\n`);
  process.exitCode = result.durability === "SYNCED" && result.cleanupStatus === "COMPLETE" ? 0 : 2;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    const failure = normalizeError(error);
    process.stderr.write(
      `${JSON.stringify({ status: "REJECTED", code: failure.code, validationCode: failure.validationCode, reportPath: failure.reportPath, cleanupStatus: failure.cleanupStatus })}\n`
    );
    process.exitCode = 1;
  });
}

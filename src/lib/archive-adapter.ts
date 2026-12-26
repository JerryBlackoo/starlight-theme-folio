/** F-005: build-time, public-only BrushUP exchange contract reader.
 * It never opens a path, fetches a source URL, renders a body or activates data.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { scanArchiveMarkdown } from "./archive-markdown-references.ts";
import type { ArchiveMediaRelease } from "./archive-media-release.ts";
import { isArchivePrintable } from "./archive-unicode15.ts";

const VERSION = "0.1.0";
const TABLES = [
  "rights",
  "categories",
  "knowledge_points",
  "documents",
  "assets",
  "questions",
  "occurrences",
] as const;
type TableName = (typeof TABLES)[number];
const LIMITS = Object.freeze({
  files: 100_000,
  bytes: 128 * 1024 ** 2,
  tableBytes: 16 * 1024 ** 2,
  manifestBytes: 64 * 1024,
  rowBytes: 1024 ** 2,
  rows: 100_000,
  depth: 32,
  // Bound actual span processing independently from stored package bytes. A
  // single text span may need one hash and one UTF-8 check.
  occurrenceSpanWorkBytes: 256 * 1024 ** 2,
});

export class ArchiveContractError extends Error {
  readonly code: string;
  constructor(code: string) {
    // Deliberately never echo a submitted URL, raw text or metadata identifier.
    super(`Archive contract rejected: ${code}`);
    this.name = "ArchiveContractError";
    this.code = code;
  }
}
function require(ok: unknown, code: string): asserts ok {
  if (!ok) throw new ArchiveContractError(code);
}
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const digestPattern = /^[0-9a-f]{64}$/u;
const versionPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u;
const filePattern = /^blobs\/[0-9a-f]{64}$/u;
const canonicalId = (prefix: string) => new RegExp(`^${prefix}-[a-z0-9][a-z0-9_-]{0,79}$`, "u");
const text = z.string().refine(s => !/[\u0000-\u001f\u007f-\u009f\p{Cs}]/u.test(s));
const sized = (max: number) =>
  text.refine(s => {
    const n = Array.from(s).length;
    return n >= 1 && n <= max;
  });
const pattern = (p: RegExp) => text.refine(s => p.test(s));
const id = (prefix: string) => pattern(canonicalId(prefix));
const hash = pattern(digestPattern);
const version = pattern(versionPattern);
const decision = z.enum(["full_archive", "metadata_only", "blocked", "unresolved"]);
const delivery = z.enum(["included", "metadata_only", "blocked", "unresolved", "not_archived"]);
const grant = z.enum([
  "publish_catalog_metadata",
  "fetch_and_archive_body",
  "parse_body",
  "publish_fulltext_index",
  "redistribute_body",
]);
type Grant = z.infer<typeof grant>;
const unique = <T extends z.ZodType<string>>(s: T) =>
  z.array(s).refine(a => new Set(a).size === a.length);
const printable = isArchivePrintable;
const title = sized(256)
  .refine(s => s.trim().length > 0 && printable(s))
  .nullable();
const urlSchema = sized(2048).refine(s => /^https:\/\/[^\s?#\\]+$/u.test(s));
const media = pattern(/^[a-z0-9][a-z0-9.+_-]*\/[a-z0-9][a-z0-9.+_-]*$/u).nullable();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const sidecar = z.strictObject({ rows: count, sha256: hash });
const manifestSchema = z.strictObject({
  schemaVersion: z.literal(VERSION),
  datasetVersion: version,
  audience: z.enum(["public", "private"]),
  tables: z.strictObject({
    rights: sidecar,
    categories: sidecar,
    knowledge_points: sidecar,
    documents: sidecar,
    assets: sidecar,
    questions: sidecar,
    occurrences: sidecar,
  }),
});
const rightsSchema = z.strictObject({
  id: id("right"),
  resourceId: pattern(/^(?:doc|asset)-[a-z0-9][a-z0-9_-]{0,79}$/u),
  resourceVersion: version,
  sourceUrl: urlSchema,
  decision,
  grants: unique(grant),
  basis: z.enum([
    "original",
    "licensed",
    "permission",
    "public_domain",
    "metadata_permission",
    "access_restricted",
    "unknown",
  ]),
  evidenceId: id("proof").nullable(),
});
const categorySchema = z.strictObject({
  id: id("cat"),
  label: sized(240),
  parentId: id("cat").nullable(),
});
const knowledgeSchema = z.strictObject({
  id: id("kp"),
  label: sized(240),
  categoryIds: unique(id("cat")),
});
const resource = {
  sourceUrl: urlSchema,
  rightsId: id("right"),
  delivery,
  mediaType: media,
  blobSha256: hash.nullable(),
  resourceVersion: version,
};
const documentSchema = z.strictObject({
  id: id("doc"),
  title,
  ...resource,
  categoryIds: unique(id("cat")),
  assetIds: unique(id("asset")),
});
const assetSchema = z.strictObject({ id: id("asset"), ...resource });
const questionSchema = z.strictObject({
  id: id("q"),
  primaryOccurrenceId: id("occ"),
  knowledgePointIds: unique(id("kp")),
});
const occurrenceSchema = z.strictObject({
  id: id("occ"),
  questionId: id("q"),
  documentId: id("doc"),
  startByte: count,
  endByte: count,
  fragmentSha256: hash,
});

function utf8(raw: Uint8Array): string {
  try {
    // Preserve a leading BOM rather than silently stripping it.
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw);
  } catch {
    throw new ArchiveContractError("invalid-utf8");
  }
}

/** JSON.parse alone silently accepts duplicate member names and loses numeric
 * spelling. Inspect token boundaries first; the v0.1 wire has integers only.
 * Escaped member names are compared after their exact JSON string decoding.
 */
function strictJSON(raw: Uint8Array): unknown {
  const s = utf8(raw);
  let i = 0;
  const ws = () => {
    while (i < s.length && /[ \t\r\n]/u.test(s[i]!)) i += 1;
  };
  const stringToken = (): string => {
    require(s[i] === '"', "json-string");
    const start = i++;
    while (i < s.length) {
      const c = s[i++]!;
      if (c === "\\") {
        i += 1;
        continue;
      }
      if (c === '"') {
        try {
          return JSON.parse(s.slice(start, i)) as string;
        } catch {
          throw new ArchiveContractError("json-string");
        }
      }
    }
    throw new ArchiveContractError("json-string");
  };
  const int = /-?(?:0|[1-9][0-9]*)/y;
  const walk = (depth: number): void => {
    require(depth <= LIMITS.depth, "json-depth");
    ws();
    const c = s[i];
    if (c === '"') {
      stringToken();
      return;
    }
    if (c === "{") {
      i += 1;
      ws();
      const keys = new Set<string>();
      if (s[i] === "}") {
        i += 1;
        return;
      }
      for (;;) {
        ws();
        const key = stringToken();
        require(!keys.has(key), "json-duplicate-key");
        keys.add(key);
        ws();
        require(s[i++] === ":", "json-colon");
        walk(depth + 1);
        ws();
        const end = s[i++];
        if (end === "}") return;
        require(end === ",", "json-object");
      }
    }
    if (c === "[") {
      i += 1;
      ws();
      if (s[i] === "]") {
        i += 1;
        return;
      }
      for (;;) {
        walk(depth + 1);
        ws();
        const end = s[i++];
        if (end === "]") return;
        require(end === ",", "json-array");
      }
    }
    for (const t of ["true", "false", "null"]) {
      if (s.startsWith(t, i)) {
        i += t.length;
        return;
      }
    }
    int.lastIndex = i;
    const n = int.exec(s);
    require(n && Number.isSafeInteger(Number(n[0])), "json-integer");
    i = int.lastIndex;
  };
  walk(0);
  ws();
  require(i === s.length, "json-extra-token");
  try {
    return JSON.parse(s);
  } catch {
    throw new ArchiveContractError("json-syntax");
  }
}
function checked<T>(schema: z.ZodType<T>, raw: Uint8Array, what: string): T {
  const parsed = schema.safeParse(strictJSON(raw));
  require(parsed.success, `shape-${what}`);
  return parsed.data;
}

export { printable as isArchivePathPrintable };

/** Syntactic dialect only: these strings are not network permission. */
function canonicalUrl(s: string): void {
  require(s.length <= 2048 && /^[\x21-\x7e]+$/u.test(s) && !/[\\?#]/u.test(s), "url");
  const m = /^https:\/\/([a-z0-9.-]+)(?::([1-9][0-9]{0,4}))?(\/[A-Za-z0-9._~+/%-]*)$/u.exec(s);
  require(m, "url");
  const host = m[1]!,
    port = m[2],
    path = m[3]!;
  const labels = host.split(".");
  require(host.length <= 253 &&
    labels.length >= 2 &&
    labels.every(x => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(x)) &&
    (!port || Number(port) <= 65535), "url");
  require(!/%(?![0-9A-F]{2})/u.test(path), "url-encoding");
  for (const octet of path.matchAll(/%([0-9A-F]{2})/gu)) {
    require(Number.parseInt(octet[1]!, 16) >= 128 || octet[1] === "20", "url-encoding");
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    throw new ArchiveContractError("url-encoding");
  }
  const slashCount = (x: string) => x.split("/").length;
  for (const candidate of [decoded, decoded.normalize("NFKC")]) {
    require(printable(candidate) &&
      !/[?#@\\;=&%:]/u.test(candidate) &&
      candidate.split("/").every(part => part !== "." && part !== "..") &&
      slashCount(candidate) === slashCount(path), "url-path");
  }
}

export interface TrustedArchivePin {
  /** Obtained from an independently trusted release; never inferred from the same input package. */
  readonly manifestSha256: string;
  readonly datasetVersion: string;
  readonly audience: "public";
}

export interface ArchiveValidationLimits {
  /** Optional tighter local work cap, in bytes of occurrence hash + UTF-8 operations.
   * It may only reduce the fixed consumer limit, never relax it.
   */
  readonly maxOccurrenceSpanWorkBytes?: number;
}

type MarkdownDocumentState =
  | ReturnType<typeof scanArchiveMarkdown>["state"]
  | "omitted"
  | "no-parse-grant"
  | "unsupported-media"
  | "byte-limit";

function tableRows(raw: Uint8Array): Uint8Array[] {
  const rows: Uint8Array[] = [];
  let start = 0;
  for (let i = 0; i <= raw.length; i += 1) {
    if (i !== raw.length && raw[i] !== 10) continue;
    if (i === raw.length && start === i) break; // empty file or one final LF
    require(i > start && i - start <= LIMITS.rowBytes, "jsonl-row");
    require(rows.length < LIMITS.rows, "row-limit");
    rows.push(raw.subarray(start, i));
    start = i + 1;
  }
  return rows;
}
type DeepReadonly<T> = T extends readonly (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;
function freeze<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

/** No filesystem reader here: F-006 owns no-follow path staging and atomic
 * activation. This function accepts a complete bounded byte map and returns
 * only validated public metadata. The original blobs are never returned.
 */
export function validateArchiveExchange(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  limits?: ArchiveValidationLimits
) {
  return inspectArchiveSnapshot(input, pin, limits, "metadata").catalog;
}

/** @internal Only the offline link audit consumes these unrendered references. */
export function inspectArchiveMarkdown(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin
) {
  return inspectArchiveSnapshot(input, pin, undefined, "markdown");
}

/** Owned bytes eligible for the selected media proof. */
export interface ArchiveMediaCandidate {
  readonly assetId: string;
  readonly originalUrl: string;
  readonly resourceVersion: string;
  readonly originalSha256: string | null;
  readonly mediaType: string | null;
  readonly delivery: string;
  readonly parseAllowed: boolean;
  readonly bytes: Uint8Array | null;
}

/** Inspect static PNG proof without returning package or normalized image bytes. */
export async function auditArchivePngAssets(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin
) {
  const { catalog, mediaCandidates } = inspectArchiveSnapshot(input, pin, undefined, "png");
  const { verifyArchivePngCandidates } = await import("./archive-png-proof.ts");
  return {
    manifestSha256: catalog.manifestSha256,
    datasetVersion: catalog.datasetVersion,
    assets: await verifyArchivePngCandidates(mediaCandidates),
  };
}

/** Return a static SVG proof without publishing package or sanitized bytes. */
export async function auditArchiveSvgAssets(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin
) {
  const { catalog, mediaCandidates } = inspectArchiveSnapshot(input, pin, undefined, "svg");
  const { verifyArchiveSvgCandidates } = await import("./archive-svg-proof.ts");
  return {
    manifestSha256: catalog.manifestSha256,
    datasetVersion: catalog.datasetVersion,
    assets: verifyArchiveSvgCandidates(mediaCandidates),
  };
}

const mediaReleaseSchema = z.strictObject({
  schemaVersion: z.literal("archive-media-release/v1"),
  packageManifestSha256: hash,
  assets: z
    .array(
      z.strictObject({
        assetId: id("asset"),
        resourceVersion: version,
        originalSha256: hash,
        normalizedSha256: hash,
        evidenceId: id("proof"),
        profile: z.enum(["normalized-png-v1", "static-svg-v1"]),
        redistributeDerivative: z.literal(true),
      })
    )
    .max(128),
});

export interface TrustedMediaReleasePin {
  readonly sha256: string;
}

/** Prepare strictly approved derivatives in memory for a later build stage. */
export async function prepareArchiveMediaRelease(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  releaseBytes: Uint8Array,
  releasePin: TrustedMediaReleasePin
) {
  const releaseSha256 = releasePin?.sha256;
  require(releaseBytes instanceof Uint8Array &&
    releaseBytes.byteLength <= 128 * 1024 &&
    typeof releaseSha256 === "string" &&
    digestPattern.test(releaseSha256), "media-release-pin");
  const releaseSnapshot = new Uint8Array(releaseBytes);
  require(sha(releaseSnapshot) === releaseSha256, "media-release-pin");
  const release: ArchiveMediaRelease = checked(
    mediaReleaseSchema,
    releaseSnapshot,
    "media-release"
  );
  const ids = new Set(release.assets.map(approval => approval.assetId));
  require(ids.size === release.assets.length, "media-release-duplicate-asset");
  const archivePin = {
    manifestSha256: pin?.manifestSha256,
    datasetVersion: pin?.datasetVersion,
    audience: pin?.audience,
  };
  const { catalog, mediaCandidates } = inspectArchiveSnapshot(
    input,
    archivePin,
    undefined,
    "media-release"
  );
  require(release.packageManifestSha256 === catalog.manifestSha256, "media-release-package");
  const { materializeArchiveMedia } = await import("./archive-media-release.ts");
  return {
    manifestSha256: catalog.manifestSha256,
    datasetVersion: catalog.datasetVersion,
    releaseSha256,
    ...(await materializeArchiveMedia(mediaCandidates, release)),
  };
}

function inspectArchiveSnapshot(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  limits: ArchiveValidationLimits | undefined,
  inspection: "metadata" | "markdown" | "png" | "svg" | "media-release"
) {
  const requestedSpanWork = limits?.maxOccurrenceSpanWorkBytes;
  const maxSpanWork =
    requestedSpanWork === undefined ? LIMITS.occurrenceSpanWorkBytes : requestedSpanWork;
  require(Number.isSafeInteger(maxSpanWork) &&
    maxSpanWork >= 0 &&
    maxSpanWork <= LIMITS.occurrenceSpanWorkBytes, "span-work-limit-config");
  require(pin?.audience === "public" &&
    typeof pin.manifestSha256 === "string" &&
    digestPattern.test(pin.manifestSha256) &&
    typeof pin.datasetVersion === "string" &&
    versionPattern.test(pin.datasetVersion), "trusted-pin");
  require(input instanceof Map && input.size <= LIMITS.files, "file-limit");
  const files = new Map<string, Uint8Array>();
  let total = 0;
  for (const [p, raw] of input) {
    require(typeof p === "string" &&
      (p === "manifest.json" ||
        TABLES.some(t => p === `${t}.jsonl`) ||
        filePattern.test(p)), "filename");
    require(raw instanceof Uint8Array && !files.has(p), "file-bytes");
    total += raw.byteLength;
    require(total <= LIMITS.bytes, "byte-limit");
    require(p === "manifest.json"
      ? raw.byteLength <= LIMITS.manifestBytes
      : !p.endsWith(".jsonl") || raw.byteLength <= LIMITS.tableBytes, "file-size");
    files.set(p, new Uint8Array(raw)); // checked one owned snapshot, never re-read caller bytes
  }
  const get = (name: string) => {
    const b = files.get(name);
    require(b, "missing-file");
    return b;
  };
  const manifestBytes = get("manifest.json");
  require(sha(manifestBytes) === pin.manifestSha256, "manifest-pin");
  const manifest = checked(manifestSchema, manifestBytes, "manifest");
  require(manifest.audience === pin.audience &&
    manifest.datasetVersion === pin.datasetVersion, "destination-version");

  const expected = new Set<string>(["manifest.json"]);
  let rowTotal = 0;
  function readTable<T extends { id: string }>(
    name: TableName,
    schema: z.ZodType<T>
  ): Map<string, T> {
    const file = `${name}.jsonl`,
      raw = get(file),
      info = manifest.tables[name];
    expected.add(file);
    require(sha(raw) === info.sha256, "table-hash");
    const rows = tableRows(raw);
    require(rows.length === info.rows, "row-count");
    rowTotal += rows.length;
    require(rowTotal <= LIMITS.rows, "row-limit");
    const result = new Map<string, T>();
    for (const rawRow of rows) {
      const row = checked(schema, rawRow, name);
      require(!result.has(row.id), "duplicate-id");
      result.set(row.id, row);
    }
    return result;
  }
  const rights = readTable("rights", rightsSchema);
  const categories = readTable("categories", categorySchema);
  const knowledge = readTable("knowledge_points", knowledgeSchema);
  const documents = readTable("documents", documentSchema);
  const assets = readTable("assets", assetSchema);
  const questions = readTable("questions", questionSchema);
  const occurrences = readTable("occurrences", occurrenceSchema);
  const link = <T>(m: Map<string, T>, id: string): T => {
    const v = m.get(id);
    require(v, "dangling-reference");
    return v;
  };
  for (const r of rights.values()) {
    canonicalUrl(r.sourceUrl);
    const grants = new Set<Grant>(r.grants);
    require(grants.size === 0 || r.evidenceId !== null, "grant-evidence");
    require(grants.has("publish_catalog_metadata"), "catalog-grant");
    if (r.decision === "full_archive") {
      require(["original", "licensed", "permission", "public_domain"].includes(r.basis) &&
        grants.has("fetch_and_archive_body"), "archive-grant");
    } else {
      require([...grants].every(g => g === "publish_catalog_metadata"), "body-grant");
    }
    if (grants.has("publish_fulltext_index")) {
      require(grants.has("fetch_and_archive_body") &&
        grants.has("parse_body") &&
        grants.has("redistribute_body"), "index-grant");
    }
  }
  // Iterative parent-chain validation, avoiding recursive untrusted depth.
  const done = new Set<string>();
  for (const cat of categories.values()) {
    let cur: string | null = cat.id;
    const seen = new Set<string>();
    while (cur !== null && !done.has(cur)) {
      require(!seen.has(cur), "category-cycle");
      seen.add(cur);
      cur = link(categories, cur).parentId;
    }
    for (const cid of seen) done.add(cid);
  }
  for (const k of knowledge.values()) for (const c of k.categoryIds) link(categories, c);

  const usedRights = new Set<string>();
  const bodyProof = new Set<string>();
  function checkResource(r: z.infer<typeof documentSchema> | z.infer<typeof assetSchema>) {
    canonicalUrl(r.sourceUrl);
    const policy = link(rights, r.rightsId);
    require(policy.resourceId === r.id &&
      policy.resourceVersion === r.resourceVersion &&
      policy.sourceUrl === r.sourceUrl, "rights-scope");
    usedRights.add(policy.id);
    require(policy.decision === "full_archive"
      ? ["included", "metadata_only", "not_archived"].includes(r.delivery)
      : r.delivery === policy.decision, "rights-delivery");
    if (r.delivery === "included") {
      require(r.mediaType !== null &&
        r.blobSha256 !== null &&
        policy.decision === "full_archive" &&
        policy.grants.includes("redistribute_body"), "included-body");
      const path = `blobs/${r.blobSha256}`;
      const bytes = get(path);
      if (!bodyProof.has(path)) {
        require(sha(bytes) === r.blobSha256, "blob-hash");
        bodyProof.add(path);
      }
      expected.add(path);
    } else {
      require(r.blobSha256 === null &&
        r.mediaType === null &&
        (!("categoryIds" in r) ||
          (r.categoryIds.length === 0 && r.assetIds.length === 0)), "omitted-body");
    }
    return policy;
  }
  for (const a of assets.values()) checkResource(a);
  for (const d of documents.values()) {
    checkResource(d);
    for (const c of d.categoryIds) link(categories, c);
    for (const a of d.assetIds) link(assets, a);
  }
  require(usedRights.size === rights.size, "unused-rights");
  for (const q of questions.values()) {
    const o = link(occurrences, q.primaryOccurrenceId);
    require(o.questionId === q.id, "primary-occurrence-owner");
    for (const k of q.knowledgePointIds) link(knowledge, k);
  }
  // Body blobs have already been checked against their SHA-256 and copied into
  // our owned byte snapshot. A cached span is therefore scoped to those exact
  // immutable bytes, not to a question, an authorization or a claimed digest.
  const spans = new Map<string, { digest: string; textValidated: boolean }>();
  let spanWork = 0;
  const chargeSpanWork = (bytes: number) => {
    require(bytes <= maxSpanWork - spanWork, "span-work-limit");
    spanWork += bytes;
  };
  for (const o of occurrences.values()) {
    link(questions, o.questionId);
    const d = link(documents, o.documentId);
    require(d.delivery === "included" &&
      d.blobSha256 !== null &&
      d.mediaType !== null, "occurrence-body");
    const grants = link(rights, d.rightsId).grants;
    require(grants.includes("parse_body") &&
      grants.includes("publish_fulltext_index"), "occurrence-grant");
    const raw = get(`blobs/${d.blobSha256}`);
    require(o.startByte >= 0 &&
      o.startByte < o.endByte &&
      o.endByte <= raw.byteLength, "byte-span");
    const length = o.endByte - o.startByte;
    const spanKey = `${d.blobSha256}:${o.startByte}:${o.endByte}`;
    let verified = spans.get(spanKey);
    if (!verified) {
      // Charge each distinct SHA computation before touching the span.
      chargeSpanWork(length);
      verified = { digest: sha(raw.subarray(o.startByte, o.endByte)), textValidated: false };
      spans.set(spanKey, verified);
    }
    // Every occurrence must match its own asserted digest and own verified
    // resource rights, including when its byte computation was reused.
    require(verified.digest === o.fragmentSha256, "fragment-hash");
    if (d.mediaType.startsWith("text/") && !verified.textValidated) {
      // A binary occurrence of these bytes is not proof of valid UTF-8.
      chargeSpanWork(length);
      utf8(raw.subarray(o.startByte, o.endByte));
      verified.textValidated = true;
    }
  }
  require(expected.size === files.size &&
    [...files.keys()].every(p => expected.has(p)), "unlisted-file");

  // Explicitly map wire camelCase to the typed consumer projection; never
  // accept alternate snake_case fields. Only catalog-approved metadata
  // and safe eligibility flags leave this gate. No actual index is created.
  const output = {
    schemaVersion: manifest.schemaVersion,
    datasetVersion: manifest.datasetVersion,
    audience: manifest.audience,
    manifestSha256: pin.manifestSha256,
    counts: {
      rights: rights.size,
      categories: categories.size,
      knowledge_points: knowledge.size,
      documents: documents.size,
      assets: assets.size,
      questions: questions.size,
      occurrences: occurrences.size,
      blobs: bodyProof.size,
    },
    documents: [...documents.values()].map(d => ({
      id: d.id,
      title: d.title,
      sourceUrl: d.sourceUrl,
      resourceVersion: d.resourceVersion,
      delivery: d.delivery,
      categoryIds: d.categoryIds,
      assetIds: d.assetIds,
      bodyIncluded: d.delivery === "included",
      fulltextEligible:
        d.delivery === "included" &&
        link(rights, d.rightsId).grants.includes("publish_fulltext_index"),
    })),
    categories: [...categories.values()],
    knowledgePoints: [...knowledge.values()],
    assets: [...assets.values()].map(a => ({
      id: a.id,
      sourceUrl: a.sourceUrl,
      resourceVersion: a.resourceVersion,
      delivery: a.delivery,
      bodyIncluded: a.delivery === "included",
      mediaType: a.mediaType,
      blobSha256: a.blobSha256,
    })),
    questions: [...questions.values()],
    occurrences: [...occurrences.values()],
  };
  const catalog = freeze(output);
  const references: ({ readonly documentId: string } & ReturnType<
    typeof scanArchiveMarkdown
  >["references"][number])[] = [];
  const markdown: {
    documentId: string;
    state: MarkdownDocumentState;
    referenceCount: number;
    rawHtmlNodes: number;
  }[] = [];
  if (inspection === "markdown") {
    let remainingBytes = 4 * 1024 ** 2;
    const maxBodyBytes = 128 * 1024;
    const maxReferences = 20_000;
    for (const d of [...documents.values()].sort((a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    )) {
      const row = {
        documentId: d.id,
        state: "omitted" as MarkdownDocumentState,
        referenceCount: 0,
        rawHtmlNodes: 0,
      };
      if (d.delivery === "included" && d.blobSha256 !== null) {
        const policy = link(rights, d.rightsId);
        if (!policy.grants.includes("parse_body")) row.state = "no-parse-grant";
        else if (d.mediaType !== "text/markdown") row.state = "unsupported-media";
        else {
          const body = get(`blobs/${d.blobSha256}`);
          if (body.byteLength > maxBodyBytes || body.byteLength > remainingBytes) {
            row.state = "byte-limit";
          } else {
            remainingBytes -= body.byteLength;
            const result = scanArchiveMarkdown(body, maxReferences - references.length);
            row.state = result.state;
            row.rawHtmlNodes = result.rawHtmlNodes;
            row.referenceCount = result.references.length;
            for (const reference of result.references)
              references.push({ documentId: d.id, ...reference });
          }
        }
      }
      markdown.push(row);
    }
  }
  const mediaCandidates: ArchiveMediaCandidate[] = [];
  if (inspection === "png" || inspection === "svg" || inspection === "media-release") {
    const inspectPng = inspection !== "svg";
    const inspectSvg = inspection !== "png";
    for (const a of [...catalog.assets].sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    )) {
      const policy = link(rights, link(assets, a.id).rightsId);
      const parseAllowed = a.bodyIncluded && policy.grants.includes("parse_body");
      mediaCandidates.push({
        assetId: a.id,
        originalUrl: a.sourceUrl,
        resourceVersion: a.resourceVersion,
        originalSha256: a.blobSha256,
        mediaType: a.mediaType,
        delivery: a.delivery,
        parseAllowed,
        bytes:
          ((inspectPng && a.mediaType === "image/png") ||
            (inspectSvg && a.mediaType === "image/svg+xml")) &&
          parseAllowed &&
          a.blobSha256
            ? get(`blobs/${a.blobSha256}`)
            : null,
      });
    }
  }
  return { catalog, markdown: freeze(markdown), references: freeze(references), mediaCandidates };
}

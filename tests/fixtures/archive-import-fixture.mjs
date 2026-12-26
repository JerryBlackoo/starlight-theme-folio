import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { dirname, join } from "node:path";

export const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const bytes = text => Buffer.from(text, "utf8");
const TABLES = [
  "rights",
  "categories",
  "knowledge_points",
  "documents",
  "assets",
  "questions",
  "occurrences",
];
const grants = [
  "publish_catalog_metadata",
  "fetch_and_archive_body",
  "parse_body",
  "publish_fulltext_index",
  "redistribute_body",
];

// Original, public test data. No producer/private fixture is copied here.
export function fixture({
  version = "original-v1",
  body = "# Original practice\n\nCompute 4 + 5.\n\nAnswer: 9.\n",
  mediaType = "text/markdown",
} = {}) {
  const rows = Object.fromEntries(TABLES.map(name => [name, []]));
  const blobs = new Map();
  function resource(kind, suffix, text, decision = "full_archive") {
    const id = `${kind}-${suffix}`;
    const sourceUrl = `https://original-import.example.invalid/${suffix}`;
    const included = decision === "full_archive";
    const blob = included ? bytes(text) : null;
    if (blob) blobs.set(`blobs/${hash(blob)}`, blob);
    rows.rights.push({
      id: `right-${suffix}`,
      resourceId: id,
      resourceVersion: version,
      sourceUrl,
      decision,
      grants: included ? [...grants] : ["publish_catalog_metadata"],
      basis: included
        ? "original"
        : decision === "metadata_only"
          ? "metadata_permission"
          : "unknown",
      evidenceId: `proof-${suffix}`,
    });
    const item = {
      id,
      sourceUrl,
      rightsId: `right-${suffix}`,
      resourceVersion: version,
      delivery: included ? "included" : decision,
      mediaType: included ? (kind === "doc" ? mediaType : "text/plain") : null,
      blobSha256: blob ? hash(blob) : null,
    };
    if (kind === "doc")
      Object.assign(item, { title: `Original ${suffix}`, categoryIds: [], assetIds: [] });
    rows[kind === "doc" ? "documents" : "assets"].push(item);
    return item;
  }
  const lesson = resource("doc", "lesson", body);
  resource("doc", "zero", "# Original note\n\nNo registered questions.\n");
  resource("doc", "catalog", "", "metadata_only");
  resource("doc", "unknown", "", "unresolved");
  resource("doc", "blocked", "", "blocked");
  resource("asset", "independent", "Original independent text attachment.\n");
  rows.categories.push(
    { id: "cat-original", label: "Original", parentId: null },
    { id: "cat-addition", label: "Addition", parentId: "cat-original" }
  );
  rows.knowledge_points.push({
    id: "kp-addition",
    label: "Addition",
    categoryIds: ["cat-addition"],
  });
  lesson.categoryIds.push("cat-addition");
  const fragment = bytes("Compute 4 + 5.");
  const startByte = bytes(body).indexOf(fragment);
  if (startByte >= 0) {
    rows.questions.push({
      id: "q-addition",
      primaryOccurrenceId: "occ-addition",
      knowledgePointIds: ["kp-addition"],
    });
    rows.occurrences.push({
      id: "occ-addition",
      questionId: "q-addition",
      documentId: lesson.id,
      startByte,
      endByte: startByte + fragment.length,
      fragmentSha256: hash(fragment),
    });
  }
  return { rows, blobs, version };
}

export function pack({ rows, blobs, version }) {
  const files = new Map(blobs);
  const tables = {};
  for (const name of TABLES) {
    const raw = bytes(
      rows[name].map(row => JSON.stringify(row)).join("\n") + (rows[name].length ? "\n" : "")
    );
    files.set(`${name}.jsonl`, raw);
    tables[name] = { rows: rows[name].length, sha256: hash(raw) };
  }
  const manifest = bytes(
    JSON.stringify({ schemaVersion: "0.1.0", datasetVersion: version, audience: "public", tables })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: { manifestSha256: hash(manifest), datasetVersion: version, audience: "public" },
  };
}

export async function writePackage(directory, files) {
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  for (const [name, raw] of files) {
    await fs.mkdir(dirname(join(directory, name)), { recursive: true, mode: 0o700 });
    await fs.writeFile(join(directory, name), raw, { mode: 0o600 });
  }
}

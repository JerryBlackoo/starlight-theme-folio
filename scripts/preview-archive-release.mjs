import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readCurrentArchivePackage } from "./import-archive.mjs";

const hash = /^[a-f0-9]{64}$/u;
const version = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u;

function exactPin(input) {
  if (
    typeof input?.manifestSha256 !== "string" ||
    !hash.test(input.manifestSha256) ||
    typeof input?.datasetVersion !== "string" ||
    !version.test(input.datasetVersion) ||
    input.audience !== "public"
  )
    throw new Error("INVALID_EXPECTED_PUBLIC_PIN");
  return Object.freeze({
    manifestSha256: input.manifestSha256,
    datasetVersion: input.datasetVersion,
    audience: "public",
  });
}

async function observed(storeDirectory, expected, name) {
  // The importer revalidates the exact retained package, manifest, catalog,
  // rights and content before supplying an owned observation. This helper
  // never activates, overwrites, or publishes the package.
  const snapshot = await readCurrentArchivePackage({ storeDirectory });
  if (
    !snapshot ||
    snapshot.pin.manifestSha256 !== expected.manifestSha256 ||
    snapshot.pin.datasetVersion !== expected.datasetVersion ||
    snapshot.pin.audience !== "public"
  ) {
    throw new Error(name + "_PIN_MISMATCH");
  }
  return snapshot;
}

function rows(snapshot, table) {
  return snapshot.files
    .get(table + ".jsonl")
    .toString("utf8")
    .split("\n")
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

function documentMap(snapshot) {
  const rights = new Map(rows(snapshot, "rights").map(row => [row.id, row]));
  const catalog = new Map(snapshot.catalog.documents.map(row => [row.id, row]));
  return new Map(
    rows(snapshot, "documents").map(row => [
      row.id,
      {
        // Revalidated original document sidecar including actual blob digest and
        // associated rights row. This signature is private to the preview.
        signature: JSON.stringify([row, rights.get(row.rightsId)]),
        included: catalog.get(row.id).bodyIncluded,
        indexable: catalog.get(row.id).fulltextEligible,
      },
    ])
  );
}

/**
 * Read-only release/rollback-retention preview for two separately validated
 * public package stores. The caller supplies both independently expected pins.
 * This is an observation, never an authority to reactivate a superseded pin.
 */
export async function previewArchiveRelease({
  activeStoreDirectory,
  targetStoreDirectory,
  activePin,
  targetPin,
} = {}) {
  const activeExpected = exactPin(activePin);
  const targetExpected = exactPin(targetPin);
  const active = await observed(activeStoreDirectory, activeExpected, "ACTIVE");
  const target = await observed(targetStoreDirectory, targetExpected, "TARGET");
  const before = documentMap(active);
  const after = documentMap(target);
  const delta = {
    addedDocuments: 0,
    removedDocuments: 0,
    changedDocumentOrRightsRows: 0,
    unchangedDocumentAndRightsRows: 0,
    previouslyIncludedNowUnavailable: 0,
    previouslyIndexableNowUnavailable: 0,
    targetBodyIncludedDocuments: 0,
    targetFulltextEligibleDocuments: 0,
  };
  for (const [id, old] of before) {
    const next = after.get(id);
    if (!next) delta.removedDocuments++;
    else if (next.signature === old.signature) delta.unchangedDocumentAndRightsRows++;
    else delta.changedDocumentOrRightsRows++;
    if (old.included && !next?.included) delta.previouslyIncludedNowUnavailable++;
    if (old.indexable && !next?.indexable) delta.previouslyIndexableNowUnavailable++;
  }
  for (const [id, next] of after) {
    if (!before.has(id)) delta.addedDocuments++;
    if (next.included) delta.targetBodyIncludedDocuments++;
    if (next.indexable) delta.targetFulltextEligibleDocuments++;
  }
  const changed = activeExpected.manifestSha256 !== targetExpected.manifestSha256;
  return Object.freeze({
    schemaVersion: 1,
    status: changed ? "UPDATE_PREVIEW" : "UNCHANGED_PREVIEW",
    activePin: activeExpected,
    targetPin: targetExpected,
    delta: Object.freeze(delta),
    targetRebuildRequired: changed,
    // These are projected decisions from the exact observed package, not a
    // claim that a deployment, external permission registry or user data changed.
    targetRequiresRevalidatedPublicBuild: changed,
    failureBeforeCommit: "KEEP_ACTIVE_PREVIOUSLY_VALIDATED_VERSION",
    rollbackRetention: Object.freeze({
      observedPreviousPin: activeExpected,
      retainForReview: true,
      historicalReactivationAllowed: false,
      freshRightsReviewRequiredForHistoricalActivation: true,
    }),
    wroteStore: false,
    deploymentPerformed: false,
  });
}

async function main(args) {
  const keys = [
    "--active-store",
    "--active-manifest",
    "--active-version",
    "--target-store",
    "--target-manifest",
    "--target-version",
  ];
  const values = new Map();
  for (let i = 0; i < args.length; i += 2) {
    if (!keys.includes(args[i]) || values.has(args[i]) || !args[i + 1])
      throw new Error("CLI_ARGUMENTS");
    values.set(args[i], args[i + 1]);
  }
  if (values.size !== keys.length) throw new Error("CLI_ARGUMENTS");
  const pin = prefix => ({
    manifestSha256: values.get("--" + prefix + "-manifest"),
    datasetVersion: values.get("--" + prefix + "-version"),
    audience: "public",
  });
  const plan = await previewArchiveRelease({
    activeStoreDirectory: values.get("--active-store"),
    targetStoreDirectory: values.get("--target-store"),
    activePin: pin("active"),
    targetPin: pin("target"),
  });
  process.stdout.write(JSON.stringify(plan) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    const code = error.code ?? error.message;
    // Avoid surfacing filesystem paths or source material through the CLI.
    process.stderr.write(
      JSON.stringify({
        status: "REJECTED",
        code: /^[A-Z_]+$/u.test(code) ? code : "PREVIEW_REJECTED",
      }) + "\n"
    );
    process.exitCode = 1;
  });
}

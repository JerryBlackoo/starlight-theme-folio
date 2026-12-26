import { createHash } from "node:crypto";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const grants = [
  "publish_catalog_metadata",
  "fetch_and_archive_body",
  "parse_body",
  "publish_fulltext_index",
  "redistribute_body",
];

/** Original public examples. No fetched resource, real exam or private fixture. */
export function archiveRenderFixture({
  linkExamples = process.env.FOLIO_ARCHIVE_LINK_FIXTURE === "1",
} = {}) {
  const tables = Object.fromEntries(
    [
      "rights",
      "categories",
      "knowledge_points",
      "documents",
      "assets",
      "questions",
      "occurrences",
    ].map(name => [name, []])
  );
  const files = new Map();
  function add(
    id,
    title,
    source,
    mediaType = "text/markdown",
    delivery = "included",
    parse = true
  ) {
    const suffix = id.slice(4),
      raw = Buffer.from(source);
    const sourceUrl = `https://archive-reading.example.invalid/${suffix}/`;
    tables.rights.push({
      id: `right-${suffix}`,
      resourceId: id,
      resourceVersion: "original-1",
      sourceUrl,
      decision: delivery === "included" ? "full_archive" : delivery,
      grants:
        delivery === "included"
          ? grants.filter(
              value => parse || !["parse_body", "publish_fulltext_index"].includes(value)
            )
          : ["publish_catalog_metadata"],
      basis: delivery === "included" ? "original" : "metadata_permission",
      evidenceId: `proof-${suffix}`,
    });
    tables.documents.push({
      id,
      title,
      sourceUrl,
      rightsId: `right-${suffix}`,
      resourceVersion: "original-1",
      delivery,
      mediaType: delivery === "included" ? mediaType : null,
      blobSha256: delivery === "included" ? hash(raw) : null,
      categoryIds: delivery === "included" ? ["cat-notes"] : [],
      assetIds: [],
    });
    if (delivery === "included") files.set(`blobs/${hash(raw)}`, raw);
    return raw;
  }
  tables.categories.push({ id: "cat-notes", label: "Original reading notes", parentId: null });
  add(
    "doc-math",
    "Arithmetic and matrix notes",
    String.raw`## Identity

For a real number $x$, $(x+1)^2=x^2+2x+1$.

This is an original note, not a registered exercise. [Jump to the matrix](#matrix).${
      linkExamples
        ? "\n\n[Open the original observation note](https://archive-reading.example.invalid/note/). " +
          "[Observation note reference][observation]. [Open the catalog source](https://archive-reading.example.invalid/catalog/). " +
          "[Open the exercise source](https://archive-reading.example.invalid/question/). " +
          "[Open the external reading example](https://external-reading.example.invalid/notes/?mode=original#overview).\n\n" +
          "[observation]: https://archive-reading.example.invalid/note/"
        : ""
    }

## Matrix

$$
\begin{pmatrix}1 & 2\\3 & 4\end{pmatrix}
$$

## Piecewise definition

$$
f(x)=\begin{cases}x^2 & x\geq 0\\-x & x<0\end{cases}
$$

## Small table

| Label | Value | Meaning |
| --- | --- | --- |
| A | $1+2=3$ | First original sample |
| B | $2+3=5$ | Second original sample |

## Code example

` +
      "```ts\nconst add = (a: number, b: number) => a + b;\nconsole.log(add(2, 3));\n```\n\n" +
      String.raw`## Unsupported diagram

The source stays readable as code; no diagram script is loaded.

` +
      "```mermaid\nflowchart LR\n  A[Read] --> B[Review]\n```\n\n" +
      "## Final note\n\nThe formula, table, code and source identity belong to this one pinned synthetic archive.\n"
  );
  add(
    "doc-note",
    "Plain observation note",
    "Original observation note.\n\nThe literal text $x^2$ and **two asterisks** stay unchanged.\nNo registered questions are supplied for this note.\n",
    "text/plain"
  );
  add("doc-catalog", "Catalog entry", "", "text/markdown", "metadata_only");
  add(
    "doc-no-parse",
    "Reading permission unavailable",
    "This body must not be rendered without its parse grant.\n",
    "text/plain",
    "included",
    false
  );
  const question = add(
    "doc-question",
    "Registered exercise",
    "Compute two plus three.\n\nAnswer: five.\n"
  );
  tables.questions.push({
    id: "q-synthetic",
    primaryOccurrenceId: "occ-synthetic",
    knowledgePointIds: [],
  });
  const fragment = Buffer.from("Compute two plus three.");
  tables.occurrences.push({
    id: "occ-synthetic",
    questionId: "q-synthetic",
    documentId: "doc-question",
    startByte: 0,
    endByte: fragment.length,
    fragmentSha256: hash(question.subarray(0, fragment.length)),
  });
  const metadata = {};
  for (const [name, rows] of Object.entries(tables)) {
    const raw = Buffer.from(rows.map(row => JSON.stringify(row) + "\n").join(""));
    files.set(`${name}.jsonl`, raw);
    metadata[name] = { rows: rows.length, sha256: hash(raw) };
  }
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: "0.1.0",
      datasetVersion: "original-render-v1",
      audience: "public",
      tables: metadata,
    })
  );
  files.set("manifest.json", manifest);
  return {
    files,
    pin: {
      manifestSha256: hash(manifest),
      datasetVersion: "original-render-v1",
      audience: "public",
    },
  };
}

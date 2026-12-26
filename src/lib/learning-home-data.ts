/** F-011 public homepage data; no page generation, body rendering or URL access. */
import { readCurrentArchive } from "../../scripts/import-archive.mjs";
import { validateArchiveExchange, type TrustedArchivePin } from "./archive-adapter.ts";

type Catalog = ReturnType<typeof validateArchiveExchange>;
type Document = Catalog["documents"][number];
type Occurrence = Catalog["occurrences"][number];
type DeepReadonly<T> = T extends readonly (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

const MAX_AGGREGATION_WORK = 1_000_000;
const DOCUMENT_FIELDS = [
  "title",
  "sourceUrl",
  "resourceVersion",
  "delivery",
  "categoryIds",
  "assetIds",
  "bodyIncluded",
  "fulltextEligible",
] as const;

export interface HomepageSnapshotInput {
  readonly files: ReadonlyMap<string, Uint8Array>;
  readonly pin: TrustedArchivePin;
}

export interface HomepageDataOptions {
  /** Independently pinned public input; its chronological order is never inferred. */
  readonly compareFrom?: HomepageSnapshotInput;
  /** May tighten the fixed work cap, but never increase it. */
  readonly maxAggregationWork?: number;
}

export class HomepageDataError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`Homepage data rejected: ${code}`);
    this.name = "HomepageDataError";
    this.code = code;
  }
}

function require(ok: unknown, code: string): asserts ok {
  if (!ok) throw new HomepageDataError(code);
}

function freeze<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

const sorted = (values: Iterable<string>) => [...values].sort();
const identity = (catalog: Catalog) => ({
  schemaVersion: catalog.schemaVersion,
  datasetVersion: catalog.datasetVersion,
  manifestSha256: catalog.manifestSha256,
  audience: "public" as const,
});
const totals = (catalog: Catalog) => ({
  documents: catalog.counts.documents,
  categories: catalog.counts.categories,
  occurrences: catalog.counts.occurrences,
  uniqueQuestions: catalog.counts.questions,
});

function configuration(options: HomepageDataOptions) {
  require(options !== null && typeof options === "object" && !Array.isArray(options), "options");
  require(Object.keys(options).every(
    key => key === "compareFrom" || key === "maxAggregationWork"
  ), "options");
  const maximum =
    options.maxAggregationWork === undefined ? MAX_AGGREGATION_WORK : options.maxAggregationWork;
  require(Number.isSafeInteger(maximum) &&
    maximum >= 0 &&
    maximum <= MAX_AGGREGATION_WORK, "aggregation-limit");
  const previous = options.compareFrom;
  if (previous !== undefined) {
    require(previous !== null && typeof previous === "object", "comparison-input");
    require(Object.keys(previous).length === 2 &&
      Object.hasOwn(previous, "files") &&
      Object.hasOwn(previous, "pin"), "comparison-input");
  }
  // Validation owns and freezes the previous snapshot before an asynchronous
  // current-store read. A later caller mutation cannot change the comparison.
  return {
    maximum,
    previous: previous ? validateArchiveExchange(previous.files, previous.pin) : undefined,
  };
}

function counter() {
  return {
    documents: new Set<string>(),
    occurrences: new Set<string>(),
    questions: new Set<string>(),
    documentsWithOccurrences: 0,
    fulltextIneligibleDocuments: 0,
    delivery: { included: 0, metadata_only: 0, blocked: 0, unresolved: 0, not_archived: 0 },
  };
}
type Counter = ReturnType<typeof counter>;
interface CategoryAccumulator {
  category: Catalog["categories"][number];
  children: string[];
  direct: Counter;
  subtree: Counter;
}

function serialize(counter: Counter) {
  return {
    counts: {
      documents: counter.documents.size,
      occurrences: counter.occurrences.size,
      uniqueQuestions: counter.questions.size,
      documentsWithOccurrences: counter.documentsWithOccurrences,
      documentsWithoutOccurrences: counter.documents.size - counter.documentsWithOccurrences,
      fulltextIneligibleDocuments: counter.fulltextIneligibleDocuments,
    },
    deliveryCounts: { ...counter.delivery },
    documentIds: sorted(counter.documents),
    occurrenceIds: sorted(counter.occurrences),
    questionIds: sorted(counter.questions),
  };
}

function project(
  catalog: Catalog,
  source: "validated-input" | "observed-current",
  config: ReturnType<typeof configuration>
) {
  let used = 0;
  const charge = (amount = 1) => {
    used += amount;
    require(used <= config.maximum, "aggregation-work-limit");
  };
  const nodes = new Map<string, CategoryAccumulator>(
    catalog.categories.map(category => {
      charge();
      return [
        category.id,
        { category, children: [] as string[], direct: counter(), subtree: counter() },
      ];
    })
  );
  for (const node of nodes.values()) {
    if (node.category.parentId !== null)
      nodes.get(node.category.parentId)!.children.push(node.category.id);
  }
  const byDocument = new Map<string, Occurrence[]>();
  for (const occurrence of catalog.occurrences) {
    charge();
    const list = byDocument.get(occurrence.documentId) ?? [];
    list.push(occurrence);
    byDocument.set(occurrence.documentId, list);
  }
  const all = counter();
  const unclassified = counter();
  function add(target: Counter, document: Document, occurrences: readonly Occurrence[]) {
    charge();
    if (target.documents.has(document.id)) return;
    target.documents.add(document.id);
    target.delivery[document.delivery] += 1;
    if (occurrences.length) target.documentsWithOccurrences += 1;
    if (!document.fulltextEligible) target.fulltextIneligibleDocuments += 1;
    for (const occurrence of occurrences) {
      charge();
      target.occurrences.add(occurrence.id);
      target.questions.add(occurrence.questionId);
    }
  }
  for (const document of catalog.documents) {
    const occurrences = byDocument.get(document.id) ?? [];
    add(all, document, occurrences);
    if (!document.categoryIds.length) add(unclassified, document, occurrences);
    const visited = new Set<string>();
    for (const id of sorted(document.categoryIds)) {
      add(nodes.get(id)!.direct, document, occurrences);
      let cursor: string | null = id;
      while (cursor !== null) {
        charge();
        if (visited.has(cursor)) break;
        visited.add(cursor);
        const node: CategoryAccumulator = nodes.get(cursor)!;
        add(node.subtree, document, occurrences);
        cursor = node.category.parentId;
      }
    }
  }

  const currentTotals = totals(catalog);
  require(all.documents.size === currentTotals.documents &&
    all.occurrences.size === currentTotals.occurrences &&
    all.questions.size === currentTotals.uniqueQuestions, "contribution-mismatch");
  let comparison:
    | { status: "not-requested" }
    | {
        status: "available";
        scope: "public-document-metadata";
        from: ReturnType<typeof identity>;
        to: ReturnType<typeof identity>;
        chronologicalOrder: "not-inferred";
        addedDocumentIds: string[];
        removedDocuments: number;
        changedDocuments: { id: string; fields: (typeof DOCUMENT_FIELDS)[number][] }[];
        totalsDelta: ReturnType<typeof totals>;
      } = { status: "not-requested" };
  if (config.previous) {
    const old = new Map(config.previous.documents.map(document => [document.id, document]));
    const present = new Set(catalog.documents.map(document => document.id));
    const added: string[] = [];
    const changed: { id: string; fields: (typeof DOCUMENT_FIELDS)[number][] }[] = [];
    for (const document of catalog.documents) {
      charge();
      const before = old.get(document.id);
      if (!before) {
        added.push(document.id);
        continue;
      }
      const fields = DOCUMENT_FIELDS.filter(key => {
        const a = before[key];
        const b = document[key];
        charge(1 + (Array.isArray(a) ? a.length : 0) + (Array.isArray(b) ? b.length : 0));
        return (
          JSON.stringify(Array.isArray(a) ? sorted(a) : a) !==
          JSON.stringify(Array.isArray(b) ? sorted(b) : b)
        );
      });
      if (fields.length) changed.push({ id: document.id, fields });
    }
    let removed = 0;
    for (const id of old.keys()) {
      charge();
      if (!present.has(id)) removed += 1;
    }
    const beforeTotals = totals(config.previous);
    comparison = {
      status: "available",
      scope: "public-document-metadata",
      from: identity(config.previous),
      to: identity(catalog),
      chronologicalOrder: "not-inferred",
      addedDocumentIds: sorted(added),
      // Do not resurface old titles, source URLs or removed identifiers in a
      // current homepage model. Withdrawal policy belongs to F-039.
      removedDocuments: removed,
      changedDocuments: changed.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      totalsDelta: {
        documents: currentTotals.documents - beforeTotals.documents,
        categories: currentTotals.categories - beforeTotals.categories,
        occurrences: currentTotals.occurrences - beforeTotals.occurrences,
        uniqueQuestions: currentTotals.uniqueQuestions - beforeTotals.uniqueQuestions,
      },
    };
  }
  const global = serialize(all);
  return freeze({
    status: "available" as const,
    source,
    snapshot: identity(catalog),
    totals: currentTotals,
    denominator: "records-in-the-validated-public-package" as const,
    questionCounts: "distinct-registered-question-ids-not-all-questions-in-bodies" as const,
    unregisteredQuestionTotal: null,
    contributions: global,
    rootCategoryIds: sorted(
      catalog.categories.filter(category => category.parentId === null).map(category => category.id)
    ),
    categories: sorted(nodes.keys()).map(id => {
      const node = nodes.get(id)!;
      return {
        ...node.category,
        childCategoryIds: sorted(node.children),
        direct: serialize(node.direct),
        subtree: serialize(node.subtree),
      };
    }),
    unclassified: serialize(unclassified),
    untitledDocumentIds: sorted(
      catalog.documents.filter(document => document.title === null).map(document => document.id)
    ),
    recentUpdates: {
      status: "unavailable" as const,
      reason: "no-timestamps-in-exchange-v0.1.0" as const,
      items: null,
      sortOrder: null,
    },
    comparison,
    aggregationWork: { used, maximum: config.maximum },
  });
}

/** Preview one complete independently pinned package; this does not activate it. */
export function buildHomepageData(
  files: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  options: HomepageDataOptions = {}
) {
  const config = configuration(options);
  return project(validateArchiveExchange(files, pin), "validated-input", config);
}

/** Read and fully revalidate the observed F-006 current version; never write it. */
export async function readCurrentHomepageData({
  storeDirectory,
  ...options
}: HomepageDataOptions & { readonly storeDirectory: string }) {
  const config = configuration(options);
  const current = await readCurrentArchive({ storeDirectory });
  if (!current) {
    return freeze({
      status: "no-active-archive" as const,
      source: "observed-current" as const,
      snapshot: null,
      totals: null,
      categories: null,
      recentUpdates: {
        status: "unavailable" as const,
        reason: "no-active-archive" as const,
        items: null,
      },
    });
  }
  return project(current.catalog, "observed-current", config);
}

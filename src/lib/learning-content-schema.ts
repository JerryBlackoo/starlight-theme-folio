/** F-007: application metadata; source permissions still belong to F-005. */
import { z } from "astro/zod";
import { docsSchema } from "@astrojs/starlight/schema";
import { folioSchema } from "starlight-theme-folio/schema";
import { ArchiveContractError, validateArchiveExchange } from "./archive-adapter.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";

const sourceId = z.string().regex(/^doc-[a-z0-9][a-z0-9_-]{0,79}$/u);
const categoryId = z.string().regex(/^cat-[a-z0-9][a-z0-9_-]{0,79}$/u);
const datasetVersion = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u);
const sourceUrl = z
  .string()
  .max(2048)
  .refine(value => {
    if (!/^https:\/\/[^\s?#\\]+$/u.test(value)) return false;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }, "Expected an HTTPS source URL without credentials, query or fragment");

// All assigned categories are represented, including multiple memberships.
// These are stable category IDs, not labels or filesystem paths.
const categoryPath = z
  .array(z.array(categoryId).min(1).max(64))
  .max(64)
  .refine(
    paths =>
      paths.every(path => new Set(path).size === path.length) &&
      new Set(paths.map(path => JSON.stringify(path))).size === paths.length,
    "Expected distinct root-to-leaf paths without repeated category IDs"
  );
const questionCount = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable();
const archiveFields = { sourceId, sourceUrl, datasetVersion, categoryPath, questionCount };
const archiveKeys = Object.keys(archiveFields) as (keyof typeof archiveFields)[];

const composedSchema = docsSchema({
  extend: context =>
    folioSchema(context).extend({
      sourceId: sourceId.optional(),
      sourceUrl: sourceUrl.optional(),
      datasetVersion: datasetVersion.optional(),
      categoryPath: categoryPath.optional(),
      questionCount: questionCount.optional(),
    }),
});

/** Preserve Starlight/Folio parsing and defaults before applying the app rule. */
export function learningDocsSchema(context: Parameters<typeof composedSchema>[0]) {
  return composedSchema(context).superRefine((data, ctx) => {
    const present = archiveKeys.filter(key => data[key] !== undefined);
    if (present.length === 0) return;
    for (const key of archiveKeys) {
      if (data[key] === undefined) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "Imported metadata must be a complete group",
        });
      }
    }
    // Front matter is not a grant. Search ingestion has its own later gate.
    if (data.pagefind !== false) {
      ctx.addIssue({
        code: "custom",
        path: ["pagefind"],
        message: "Imported content remains excluded from search",
      });
    }
  });
}

/** Map one included document only after replaying the exact public wire gate.
 * Returns metadata, never source/body/asset bytes or a publication permission.
 */
export function projectArchiveDocumentMetadata(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  documentId: string
) {
  const catalog = validateArchiveExchange(input, pin);
  const document = catalog.documents.find(row => row.id === documentId);
  if (!document || !document.bodyIncluded) {
    throw new ArchiveContractError("metadata-document-not-included");
  }
  const categories = new Map(catalog.categories.map(row => [row.id, row]));
  if (document.categoryIds.length > 64) throw new ArchiveContractError("metadata-category-limit");
  const paths = document.categoryIds.map(id => {
    const path: string[] = [];
    let next: string | null = id;
    while (next !== null) {
      if (path.length >= 64) throw new ArchiveContractError("metadata-category-limit");
      const category = categories.get(next);
      if (!category) throw new ArchiveContractError("metadata-category-missing");
      path.push(next);
      next = category.parentId;
    }
    return Object.freeze(path.reverse());
  });
  // This is the number of registered question identities in this snapshot,
  // never a claim about the total questions in the original document.
  const count = document.fulltextEligible
    ? new Set(
        catalog.occurrences.filter(row => row.documentId === document.id).map(row => row.questionId)
      ).size
    : null;
  return Object.freeze({
    sourceId: document.id,
    sourceUrl: document.sourceUrl,
    datasetVersion: catalog.datasetVersion,
    categoryPath: Object.freeze(paths),
    questionCount: count,
    pagefind: false as const,
  });
}

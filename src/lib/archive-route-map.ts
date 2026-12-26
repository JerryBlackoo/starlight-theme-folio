/** F-008: plan local addresses from a validated public package. */
import {
  ArchiveContractError,
  isArchivePathPrintable,
  validateArchiveExchange,
  inspectArchiveMarkdown,
} from "./archive-adapter.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";

export const ARCHIVE_ROUTE_PREFIX = "/archive-content";

interface LegacyAlias {
  readonly documentId: string;
  readonly path: string;
}

function routePath(path: string): string {
  if (!path.startsWith("/") || path.includes("//")) {
    throw new ArchiveContractError("route-path");
  }
  if (path === "/") return path;
  const parts = path.replace(/\/$/u, "").slice(1).split("/");
  const normalized = parts.map(part => {
    try {
      const decoded = decodeURIComponent(part);
      const value = decoded.normalize("NFC");
      const compatibility = decoded.normalize("NFKC");
      if (
        compatibility === "." ||
        compatibility === ".." ||
        /[/\\%?#@;=&:]/u.test(compatibility) ||
        !isArchivePathPrintable(decoded) ||
        !isArchivePathPrintable(compatibility)
      ) {
        throw new ArchiveContractError("route-segment");
      }
      return encodeURIComponent(value);
    } catch {
      throw new ArchiveContractError("route-segment");
    }
  });
  return "/" + normalized.join("/") + "/";
}

function routeKey(path: string): string {
  // Reserve case variants too so output stays unambiguous on static hosts.
  return decodeURIComponent(path).toLowerCase().normalize("NFC");
}

/** Validate the package once and produce an address plan before materializing pages. */
export function planArchiveRoutes(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  legacyAliases: readonly LegacyAlias[] = []
) {
  return inspectArchiveRoutes(input, pin, legacyAliases).plan;
}

/** Share one fully validated snapshot with offline consumers of route metadata. */
export function inspectArchiveRoutes(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  legacyAliases: readonly LegacyAlias[] = []
) {
  const catalog = validateArchiveExchange(input, pin);
  return { catalog, plan: routePlan(catalog, legacyAliases) };
}

/** @internal Bind the extracted references to the plan from their own snapshot. */
export function inspectMarkdownArchiveRoutes(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  legacyAliases: readonly LegacyAlias[] = []
) {
  const checks = inspectArchiveMarkdown(input, pin);
  return { ...checks, plan: routePlan(checks.catalog, legacyAliases) };
}

function routePlan(
  catalog: ReturnType<typeof validateArchiveExchange>,
  legacyAliases: readonly LegacyAlias[]
) {
  const routeOwners = new Set<string>();
  const routes = new Map<
    string,
    { documentId: string; sourceUrl: string; localPath: string; aliases: string[] }
  >();
  const reserve = (path: string) => {
    const key = routeKey(path);
    if (routeOwners.has(key)) throw new ArchiveContractError("route-collision");
    routeOwners.add(key);
  };

  const omitted = [];
  for (const document of catalog.documents) {
    if (!document.bodyIncluded) {
      omitted.push({ documentId: document.id, delivery: document.delivery });
      continue;
    }
    // The wire validator already binds the exact HTTPS URL. Take the path
    // lexically so normalization never reinterprets or resolves its host.
    const sourcePath = document.sourceUrl.slice(document.sourceUrl.indexOf("/", "https://".length));
    const localPath = ARCHIVE_ROUTE_PREFIX + routePath(sourcePath);
    reserve(localPath);
    routes.set(document.id, {
      documentId: document.id,
      sourceUrl: document.sourceUrl,
      localPath,
      aliases: [localPath.slice(0, -1)],
    });
  }

  for (const alias of legacyAliases) {
    const route = routes.get(alias.documentId);
    if (!route) throw new ArchiveContractError("route-alias-document");
    const path = routePath(alias.path);
    // The existing application owns all other root paths.
    if (!path.startsWith("/posts/") || path === "/posts/") {
      throw new ArchiveContractError("route-alias-namespace");
    }
    reserve(path);
    route.aliases.push(path, path.slice(0, -1));
  }

  const anchors = new Map<string, Map<string, string[]>>();
  for (const occurrence of catalog.occurrences) {
    let questions = anchors.get(occurrence.documentId);
    if (!questions) {
      questions = new Map<string, string[]>();
      anchors.set(occurrence.documentId, questions);
    }
    const ids = questions.get(occurrence.questionId) ?? [];
    ids.push(occurrence.id);
    questions.set(occurrence.questionId, ids);
  }

  return {
    datasetVersion: catalog.datasetVersion,
    manifestSha256: catalog.manifestSha256,
    routes: [...routes.keys()].sort().map(documentId => {
      const route = routes.get(documentId)!;
      const questions = anchors.get(documentId);
      return {
        ...route,
        aliases: route.aliases.sort(),
        questionAnchors: [...(questions?.keys() ?? [])].sort().map(questionId => ({
          questionId,
          anchor: "question-" + questionId,
          occurrenceIds: questions!.get(questionId)!.sort(),
        })),
      };
    }),
    withheld: omitted.sort((left, right) => (left.documentId < right.documentId ? -1 : 1)),
  };
}

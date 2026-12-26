/** F-010: offline link and asset audit for a pinned public archive snapshot. */
import { ArchiveContractError, isArchivePathPrintable } from "./archive-adapter.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";
import { inspectArchiveRoutes, inspectMarkdownArchiveRoutes } from "./archive-route-map.ts";

interface Reference {
  readonly documentId: string;
  readonly href: string;
}

type AssetState = "omitted" | "media-validation-pending" | "svg-sanitization-pending";
type Target =
  | { kind: "document"; localPath: string | null; anchors: ReadonlySet<string> }
  | { kind: "asset"; id: string; state: AssetState };

function localCandidate(href: string, base?: URL): URL | null {
  // WHATWG URL parsing trims some invalid inputs. Check the submitted value first.
  const authority = /^https:\/\/([^/?#]+)/iu.exec(href)?.[1];
  if (
    href.length === 0 ||
    href.length > 2048 ||
    href.startsWith("//") ||
    /[\\\s]/u.test(href) ||
    /%(?![0-9a-f]{2})|%(?:2e|2f|5c|25|0[0-9a-f]|1[0-9a-f]|7f)/iu.test(href) ||
    !isArchivePathPrintable(href) ||
    (/^[a-z][a-z0-9+.-]*:/iu.test(href) &&
      (!authority || !/^[!-~]+$/u.test(authority) || /[@%]/u.test(authority)))
  )
    return null;
  try {
    const result = new URL(href, base);
    if (result.protocol !== "https:" || result.username || result.password) return null;
    if (authority && authority.toLowerCase().replace(/:443$/u, "") !== result.host) return null;
    return result;
  } catch {
    return null;
  }
}

function sourceKey(url: URL): string {
  const pathname = url.pathname.replace(/%[\da-f]{2}/giu, part => part.toUpperCase());
  // The route plan may create local aliases. The source catalog still owns
  // each path exactly, including any trailing slash.
  return url.origin + pathname;
}

function assetState(asset: { bodyIncluded: boolean; mediaType: string | null }): AssetState {
  if (!asset.bodyIncluded) return "omitted";
  return asset.mediaType === "image/svg+xml"
    ? "svg-sanitization-pending"
    : "media-validation-pending";
}

export function auditArchiveLinks(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  references: readonly Reference[],
  legacyAliases: Parameters<typeof inspectArchiveRoutes>[2] = []
) {
  if (!Array.isArray(references) || references.length > 100_000) {
    throw new ArchiveContractError("link-audit-reference-limit");
  }
  return auditReferences(inspectArchiveRoutes(input, pin, legacyAliases), references);
}

export function auditArchiveMarkdown(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin,
  legacyAliases: Parameters<typeof inspectArchiveRoutes>[2] = []
) {
  const { catalog, plan, markdown, references } = inspectMarkdownArchiveRoutes(
    input,
    pin,
    legacyAliases
  );
  const report = auditReferences({ catalog, plan }, references);
  return {
    ...report,
    markdown,
    links: report.links.map((link, index) => ({ ...link, kind: references[index]!.kind })),
  };
}

function auditReferences(
  { catalog, plan }: ReturnType<typeof inspectArchiveRoutes>,
  references: readonly Reference[]
) {
  const routes = new Map(plan.routes.map(route => [route.documentId, route]));
  const documents = new Map<string, { included: boolean; base: URL | null }>();
  const origins = new Set<string>();
  const targets = new Map<string, Target | null>();

  function register(sourceUrl: string, target: Target) {
    const url = localCandidate(sourceUrl);
    if (!url) return null;
    origins.add(url.origin);
    const key = sourceKey(url);
    targets.set(key, targets.has(key) ? null : target);
    return url;
  }

  for (const document of catalog.documents) {
    const route = routes.get(document.id);
    const base = register(document.sourceUrl, {
      kind: "document",
      localPath: route?.localPath ?? null,
      anchors: new Set(route?.questionAnchors.map(entry => entry.anchor)),
    });
    documents.set(document.id, { included: document.bodyIncluded, base });
  }

  const registeredAssets = [...catalog.assets]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map(asset => {
      const state = assetState(asset);
      const url = register(asset.sourceUrl, { kind: "asset", id: asset.id, state });
      return { asset, state, url };
    });
  const assets = registeredAssets.map(({ asset, state, url }) => {
    const sourceUrlStatus = !url
      ? "locator-review"
      : targets.get(sourceKey(url)) === null
        ? "ambiguous"
        : "indexed";
    return {
      assetId: asset.id,
      resourceVersion: asset.resourceVersion,
      originalUrl: asset.sourceUrl,
      sourceUrlStatus,
      localUrl: null,
      blobSha256: asset.blobSha256,
      mediaType: asset.mediaType,
      delivery: asset.delivery,
      state,
    };
  });

  const links = Array.from(references, (reference, referenceIndex) => {
    const source = documents.get(reference?.documentId);
    const row = { referenceIndex, documentId: source ? reference.documentId : null };
    if (!source?.included) return { ...row, state: "source-not-included" as const };
    const target =
      source.base &&
      typeof reference.href === "string" &&
      localCandidate(reference.href, source.base);
    if (!target) return { ...row, state: "malformed-reference" as const };
    if (reference.href.split("#", 1)[0]!.includes("?"))
      return { ...row, state: "query-review" as const };
    const result = targets.get(sourceKey(target));
    if (result === undefined) {
      return {
        ...row,
        state: origins.has(target.origin) ? ("missing" as const) : ("external-review" as const),
      };
    }
    if (result === null) return { ...row, state: "ambiguous" as const };
    if (result.kind === "asset") {
      // A source fragment may denote an SVG view or media segment. The
      // catalog validates neither and does not authorize dropping it.
      if (reference.href.includes("#")) return { ...row, state: "fragment-review" as const };
      return { ...row, state: result.state, assetId: result.id };
    }
    if (!result.localPath) return { ...row, state: "target-not-included" as const };
    const fragment = target.hash.slice(1);
    if (fragment && !result.anchors.has(fragment)) {
      return { ...row, state: "fragment-review" as const };
    }
    return {
      ...row,
      state: "planned-document" as const,
      plannedUrl: result.localPath + (fragment ? "#" + fragment : ""),
    };
  });

  return {
    manifestSha256: plan.manifestSha256,
    datasetVersion: plan.datasetVersion,
    assets,
    links,
  };
}

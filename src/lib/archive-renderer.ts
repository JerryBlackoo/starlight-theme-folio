/** F009 build-only display of the actually observed F006 public version. */
import { createHash } from "node:crypto";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import type { RemarkPlugins, RehypePlugins } from "@astrojs/markdown-remark";
import { readCurrentArchivePackage } from "../../scripts/import-archive.mjs";
import { createFolioMarkdownPlugins } from "../../packages/starlight-theme-folio/markdown/index.ts";
import { projectArchiveDocumentMetadata } from "./learning-content-schema.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";

const LIMITS = Object.freeze({
  documents: 64,
  bodyBytes: 2 * 1024 ** 2,
  totalBodyBytes: 8 * 1024 ** 2,
  nodes: 100_000,
  depth: 64,
  outputBytes: 8 * 1024 ** 2,
  codeBlocks: 256,
});
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
type Node = {
  type: string;
  value?: string;
  lang?: string | null;
  url?: string;
  children?: Node[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
};
export type RenderPart = Readonly<
  | { kind: "html"; html: string }
  | { kind: "code"; code: string; lang: string }
  | { kind: "plain"; text: string }
>;
type Metadata = ReturnType<typeof projectArchiveDocumentMetadata>;
type ValidatedDocumentRow = Readonly<{
  id: string;
  rightsId: string;
  mediaType: string | null;
  blobSha256: string | null;
}>;
type ValidatedRightsRow = Readonly<{ id: string; grants: readonly string[] }>;
export type ArchiveRenderedDocument = Readonly<{
  id: string;
  title: string | null;
  sourceUrl: string;
  resourceVersion: string;
  status: "rendered" | "unavailable";
  reason: string | null;
  pin: TrustedArchivePin;
  bodySha256: string | null;
  mediaType: string | null;
  bodyBytes: number | null;
  metadata: Metadata | null;
  parts: readonly RenderPart[];
  fallbackLanguages: readonly string[];
}>;

export class ArchiveRenderError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(`Archive rendering rejected: ${code}`);
    this.name = "ArchiveRenderError";
    this.code = code;
  }
}
function require(ok: unknown, code: string): asserts ok {
  if (!ok) throw new ArchiveRenderError(code);
}

async function markdownParts(source: string, readingIds: ReadonlyMap<string, string | null>) {
  const code: { code: string; lang: string }[] = [];
  const fallbacks = new Set<string>();
  // Only the audited, no-I/O subset of the theme's existing plugin factory.
  // Imported HTML, JSX, front matter and image nodes are already refused by F006.
  const plugins = createFolioMarkdownPlugins({
    markdown: {
      includes: false,
      marker: true,
      abbreviations: false,
      richTable: false,
      mermaid: false,
      mindmap: false,
      figureMath: false,
      tableLayout: true,
      imageZoom: false,
    },
    perf: {
      prosePatch: "off",
      contentVisibility: false,
      headingLinks: false,
      katexOutput: "mathml",
      imageAttrs: false,
    },
  });
  function admittedTree() {
    return (tree: Node) => {
      let count = 0;
      const pending = [{ node: tree, depth: 0 }];
      while (pending.length) {
        const { node, depth } = pending.pop()!;
        require(++count <= LIMITS.nodes && depth <= LIMITS.depth, "AST_LIMIT");
        require(![
          "html",
          "image",
          "imageReference",
          "mdxjsEsm",
          "mdxJsxFlowElement",
          "mdxJsxTextElement",
        ].includes(node.type), "UNADMITTED_NODE");
        if ((node.type === "link" || node.type === "definition") && node.url) {
          const targetId = readingIds.get(node.url);
          if (targetId) node.url = `../${encodeURIComponent(targetId)}/`;
        }
        if (node.type === "code") {
          require(code.length < LIMITS.codeBlocks, "CODE_LIMIT");
          const originalLang = node.lang?.toLowerCase() || "text";
          const lang =
            /^[a-z0-9][a-z0-9+._-]{0,31}$/u.test(originalLang) &&
            !["mermaid", "mindmap", "table"].includes(originalLang)
              ? originalLang
              : "text";
          if (lang !== originalLang) fallbacks.add(originalLang.slice(0, 32));
          const index = code.push({ code: node.value ?? "", lang }) - 1;
          // A parser-created placeholder, never a tag supplied by the package.
          node.type = "folioArchiveCode";
          delete node.value;
          delete node.lang;
          delete node.children;
          node.data = { hName: "folio-import-code", hProperties: { "data-index": String(index) } };
        } else if (node.children) {
          for (let i = node.children.length - 1; i >= 0; i--)
            pending.push({ node: node.children[i]!, depth: depth + 1 });
        }
      }
    };
  }
  function rejectMathDiagnostics() {
    return (_tree: unknown, file: { messages: { source?: string }[] }) => {
      require(!file.messages.some(
        message => message.source === "rehype-katex"
      ), "MATH_UNSUPPORTED");
    };
  }
  const renderer = await createMarkdownProcessor({
    gfm: true,
    smartypants: false,
    syntaxHighlight: false,
    remarkRehype: { allowDangerousHtml: false },
    remarkPlugins: [admittedTree, ...plugins.remarkPlugins] as RemarkPlugins,
    rehypePlugins: [...plugins.rehypePlugins, rejectMathDiagnostics] as RehypePlugins,
  });
  const rendered = await renderer.render(source);
  require(!rendered.code.includes('class="katex-error"'), "MATH_UNSUPPORTED");
  require(rendered.metadata.localImagePaths.length === 0 &&
    rendered.metadata.remoteImagePaths.length === 0, "UNEXPECTED_IMAGE");
  require(Buffer.byteLength(rendered.code) <= LIMITS.outputBytes, "OUTPUT_LIMIT");
  const parts: RenderPart[] = [];
  const marker = /<folio-import-code data-index="(\d+)"><\/folio-import-code>/gu;
  let start = 0;
  const used = new Set<number>();
  for (const match of rendered.code.matchAll(marker)) {
    const index = Number(match[1]);
    require(code[index] && !used.has(index), "CODE_PLACEHOLDER");
    if (match.index > start)
      parts.push(Object.freeze({ kind: "html", html: rendered.code.slice(start, match.index) }));
    parts.push(Object.freeze({ kind: "code", ...code[index]! }));
    used.add(index);
    start = match.index + match[0].length;
  }
  if (start < rendered.code.length)
    parts.push(Object.freeze({ kind: "html", html: rendered.code.slice(start) }));
  require(used.size === code.length, "CODE_PLACEHOLDER");
  return { parts: Object.freeze(parts), fallbackLanguages: Object.freeze([...fallbacks].sort()) };
}

/** No package fallback: missing current is explicit; corrupt current throws.
 * Every rendered body belongs to the exact single observed, fully validated pin.
 * Full-text search is always disabled, including for source grants that permit it.
 */
export async function renderCurrentArchive({ storeDirectory }: { storeDirectory: string }) {
  const snapshot = await readCurrentArchivePackage({ storeDirectory });
  if (!snapshot)
    return Object.freeze({
      status: "no-active-archive" as const,
      pin: null,
      documents: Object.freeze([]),
    });
  const { catalog, pin } = snapshot;
  const files = snapshot.files!;
  require(catalog.documents.length <= LIMITS.documents, "DOCUMENT_LIMIT");
  // These exact owned JSONL bytes have already passed the full F005 schema.
  const rows = <T>(name: string): T[] =>
    files
      .get(`${name}.jsonl`)!
      .toString("utf8")
      .split("\n")
      .filter(Boolean)
      .map((line: string) => JSON.parse(line) as T);
  const rawDocuments = new Map(
    rows<ValidatedDocumentRow>("documents").map(row => [row.id, row] as const)
  );
  const rights = new Map(rows<ValidatedRightsRow>("rights").map(row => [row.id, row] as const));
  const questionDocuments = new Set(catalog.occurrences.map(row => row.documentId));
  const mayParse = (documentId: string) =>
    rights.get(rawDocuments.get(documentId)!.rightsId)!.grants.includes("parse_body");
  // The reading pages are siblings under the same Astro route. Match literal
  // catalog URLs so source variants, unproven anchors and queries stay intact.
  const readingIds = new Map<string, string | null>();
  for (const document of catalog.documents) {
    const available =
      document.bodyIncluded && mayParse(document.id) && !questionDocuments.has(document.id);
    readingIds.set(
      document.sourceUrl,
      available && !readingIds.has(document.sourceUrl) ? document.id : null
    );
  }
  for (const asset of catalog.assets) readingIds.set(asset.sourceUrl, null);

  const documents: ArchiveRenderedDocument[] = [];
  let totalBodyBytes = 0;
  const fixedPin = Object.freeze({ ...pin }) as TrustedArchivePin;
  for (const document of catalog.documents) {
    const base = {
      id: document.id,
      title: document.title,
      sourceUrl: document.sourceUrl,
      resourceVersion: document.resourceVersion,
      pin: fixedPin,
    };
    const unavailable = (reason: string) =>
      Object.freeze({
        ...base,
        status: "unavailable" as const,
        reason,
        bodySha256: null,
        mediaType: null,
        bodyBytes: null,
        metadata: null,
        parts: Object.freeze([]),
        fallbackLanguages: Object.freeze([]),
      });
    if (!document.bodyIncluded) {
      documents.push(unavailable(document.delivery));
      continue;
    }
    const row = rawDocuments.get(document.id)!;
    if (!mayParse(document.id)) {
      documents.push(unavailable("parse-body-not-permitted"));
      continue;
    }
    // Wire 0.1 does not separate answers from question bodies. Do not invent an
    // answer parser or expose a registered question through an ordinary note page.
    if (questionDocuments.has(document.id)) {
      documents.push(unavailable("question-structure-required"));
      continue;
    }
    require(row.mediaType === "text/plain" || row.mediaType === "text/markdown", "CONTENT_PROFILE");
    require(row.blobSha256 !== null, "BODY_IDENTITY");
    const raw = files.get(`blobs/${row.blobSha256}`)!;
    totalBodyBytes += raw.length;
    require(raw.length <= LIMITS.bodyBytes &&
      totalBodyBytes <= LIMITS.totalBodyBytes, "BODY_LIMIT");
    const source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw);
    const metadata = projectArchiveDocumentMetadata(files, fixedPin, document.id);
    const content =
      row.mediaType === "text/plain"
        ? {
            parts: Object.freeze([Object.freeze({ kind: "plain" as const, text: source })]),
            fallbackLanguages: Object.freeze([]),
          }
        : await markdownParts(source, readingIds);
    documents.push(
      Object.freeze({
        ...base,
        status: "rendered",
        reason: null,
        bodySha256: hash(raw),
        mediaType: row.mediaType,
        bodyBytes: raw.length,
        metadata,
        ...content,
      })
    );
  }
  return Object.freeze({
    status: "available" as const,
    pin: fixedPin,
    documents: Object.freeze(documents),
  });
}

/** Extract CommonMark links without compiling or rendering content. */
import { fromMarkdown } from "mdast-util-from-markdown";

interface MarkdownReference {
  readonly kind: "link" | "image";
  readonly href: string;
}

type ScanState =
  | "scanned"
  | "utf8-review"
  | "frontmatter-review"
  | "parse-review"
  | "reference-limit";
interface MarkdownScan {
  readonly state: ScanState;
  readonly references: readonly MarkdownReference[];
  readonly rawHtmlNodes: number;
}

function review(state: Exclude<ScanState, "scanned">): MarkdownScan {
  return { state, references: [], rawHtmlNodes: 0 };
}

function documentBody(text: string): string | null {
  const opening = /^(?:[ \t]*\n)*(---|\+\+\+)[ \t]*\n/u.exec(text);
  if (!opening) return text;
  const closing = opening[1] === "---" ? /^---[ \t]*$/gmu : /^\+\+\+[ \t]*$/gmu;
  closing.lastIndex = opening[0].length;
  const end = closing.exec(text);
  return end ? text.slice(closing.lastIndex) : null;
}

function* descendants(root: ReturnType<typeof fromMarkdown>) {
  const pending: (typeof root.children)[number][] = [...root.children].reverse();
  while (pending.length) {
    const node = pending.pop()!;
    yield node;
    if ("children" in node) {
      for (let i = node.children.length - 1; i >= 0; i -= 1) pending.push(node.children[i]!);
    }
  }
}

export function scanArchiveMarkdown(bytes: Uint8Array, maxReferences: number): MarkdownScan {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return review("utf8-review");
  }
  // CommonMark treats CR, LF and CRLF as equivalent line endings.
  const body = documentBody(text.replace(/\r\n?/gu, "\n"));
  if (body === null) return review("frontmatter-review");

  let root: ReturnType<typeof fromMarkdown>;
  try {
    root = fromMarkdown(body);
  } catch {
    return review("parse-review");
  }

  const definitions = new Map<string, string>();
  for (const node of descendants(root)) {
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  }

  let rawHtmlNodes = 0;
  const references: MarkdownReference[] = [];
  for (const node of descendants(root)) {
    if (node.type === "html") rawHtmlNodes += 1;
    let reference: MarkdownReference | undefined;
    if (node.type === "link" || node.type === "image") {
      reference = { kind: node.type, href: node.url };
    } else if (node.type === "linkReference" || node.type === "imageReference") {
      const href = definitions.get(node.identifier);
      if (href !== undefined) {
        reference = { kind: node.type === "linkReference" ? "link" : "image", href };
      }
    }
    if (reference) {
      if (references.length >= maxReferences) return review("reference-limit");
      references.push(reference);
    }
  }
  return { state: "scanned", references, rawHtmlNodes };
}

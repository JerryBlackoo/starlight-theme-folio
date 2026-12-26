/** Public metadata only. No source bodies or private archive input is published. */
import { createHash } from "node:crypto";
import { archiveRenderFixture } from "../../fixtures/archive-render-fixture.mjs";
import { validateArchiveExchange } from "./archive-adapter.ts";
import type { TrustedArchivePin } from "./archive-adapter.ts";

const title = "Public metadata catalog";
const description =
  "Selected public catalog metadata only; source bodies and answers are not included.";
const fixtureLink = "https://learning.example.invalid/fixtures/metadata-feed/catalog.md";
const xmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};
const xml = (value: string) => value.replace(/[&<>"']/g, char => xmlEntities[char]!);
const markdownLabel = (value: string) =>
  value
    .replace(/[&<>]/g, char => xmlEntities[char]!)
    .replace(/[\\`*_[\]()!]/g, char => "\\" + char);

/** Validate the complete independently pinned public exchange; never accept
 * caller-made catalog rows or infer publish rights from a manifest's label.
 * This deliberately omits even catalog-permitted withheld entries. No public
 * body, answer, asset, receipt, raw/LLMs service or MCP permission is added.
 */
export function buildPublicMetadataFeeds(
  input: ReadonlyMap<string, Uint8Array>,
  pin: TrustedArchivePin
) {
  const catalog = validateArchiveExchange(input, pin);
  const documents = catalog.documents
    .filter(
      d => d.delivery === "included" && d.bodyIncluded && d.fulltextEligible && d.title !== null
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (documents.length > 1000) {
    throw new Error("Public metadata feed exceeds the fixed 1000-item limit.");
  }
  const links = documents.map(d => `- [${markdownLabel(d.title!)}](${d.sourceUrl})`).join("\n");
  const markdown = `# ${title}\n\n${description}\n\n${links}\n`;
  const items = documents
    .map(d => {
      const guid = createHash("sha256")
        .update(`${d.id}\0${d.resourceVersion}\0${d.sourceUrl}`)
        .digest("hex");
      return `    <item><title>${xml(d.title!)}</title><link>${xml(d.sourceUrl)}</link><guid isPermaLink="false">urn:folio:${guid}</guid></item>`;
    })
    .join("\n");
  const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${xml(title)}</title>\n    <link>${xml(fixtureLink)}</link>\n    <description>${xml(description)}</description>\n${items}\n  </channel>\n</rss>\n`;
  return Object.freeze({ markdown, llms: markdown, rss });
}

/** Explicit fixture route, not an environment- or filesystem-selected archive.
 * The fixture's producer pin is known from the same owned synthetic generator.
 * Global raw Markdown, LLMs, RSS and MCP switches stay disabled.
 */
export function fixturePublicMetadataFeeds() {
  const fixture = archiveRenderFixture();
  return buildPublicMetadataFeeds(fixture.files, fixture.pin as TrustedArchivePin);
}

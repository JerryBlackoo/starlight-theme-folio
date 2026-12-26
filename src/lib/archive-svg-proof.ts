/** Bounded parse and reserialization of a static SVG profile. */
import { createHash } from "node:crypto";
import sax from "sax";
import type { ArchiveMediaCandidate } from "./archive-adapter.ts";
import type { CaptureDerivative } from "./archive-media-release.ts";

const namespace = "http://www.w3.org/2000/svg";
const maxBytes = 128 * 1024;
const invalidXml = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u;
const decimal = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/u;
const geometry = new Map([
  ["svg", ["viewBox", "width", "height"]],
  ["g", []],
  ["title", []],
  ["desc", []],
  ["path", ["d"]],
  ["rect", ["x", "y", "width", "height", "rx", "ry"]],
  ["circle", ["cx", "cy", "r"]],
  ["ellipse", ["cx", "cy", "rx", "ry"]],
  ["line", ["x1", "x2", "y1", "y2"]],
  ["polyline", ["points"]],
  ["polygon", ["points"]],
]);
const colors = new Set([
  "none",
  "currentColor",
  "transparent",
  "black",
  "white",
  "gray",
  "grey",
  "red",
  "green",
  "blue",
  "navy",
  "teal",
  "orange",
  "yellow",
  "purple",
  "silver",
]);
const paint = new Set([
  "fill",
  "stroke",
  "fill-rule",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
]);

type SvgHold = "invalid-svg" | "unsupported-svg" | "svg-limit";
class SvgRejected extends Error {
  readonly state: SvgHold;

  constructor(state: SvgHold) {
    super(state);
    this.state = state;
  }
}

function reject(state: SvgHold): never {
  throw new SvgRejected(state);
}

function number(value: string, min = -1_000_000, max = 1_000_000): boolean {
  return decimal.test(value) && Number(value) >= min && Number(value) <= max;
}

function values(value: string): string[] {
  return value.trim().split(/[\t\n\r ,]+/u);
}

function validAttribute(element: string, name: string, value: string): boolean {
  if (value.length > 8192 || invalidXml.test(value)) return false;
  if (name === "xmlns") return element === "svg" && value === namespace;
  const allowed = geometry.get(element)!;
  if (!allowed.includes(name) && !(element !== "title" && element !== "desc" && paint.has(name))) {
    return false;
  }
  switch (name) {
    case "fill":
    case "stroke":
      return colors.has(value) || /^#(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/iu.test(value);
    case "fill-rule":
      return value === "nonzero" || value === "evenodd";
    case "stroke-linecap":
      return ["butt", "round", "square"].includes(value);
    case "stroke-linejoin":
      return ["miter", "round", "bevel"].includes(value);
    case "opacity":
    case "fill-opacity":
    case "stroke-opacity":
      return number(value, 0, 1);
    case "viewBox": {
      const parts = values(value);
      if (parts.length !== 4) return false;
      return (
        number(parts[0]!) &&
        number(parts[1]!) &&
        number(parts[2]!, 0.000001, 4096) &&
        number(parts[3]!, 0.000001, 4096)
      );
    }
    case "points": {
      const parts = values(value);
      if (parts.length < (element === "polygon" ? 6 : 4)) return false;
      return parts.length <= 2048 && parts.length % 2 === 0 && parts.every(part => number(part));
    }
    case "d":
      // A narrow data alphabet for geometry; the browser's path semantics are
      // outside this offline proof.
      return /^[\t\n\r ]*[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+, .\t\n\r-]*$/u.test(value);
    case "width":
    case "height":
      return element === "svg" ? number(value, 0.000001, 4096) : number(value, 0);
    case "r":
    case "rx":
    case "ry":
    case "stroke-width":
      return number(value, 0);
    default:
      return number(value);
  }
}

function escaped(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\r", "&#13;");
}

type SvgProof = {
  state: "sanitized-svg";
  elementCount: number;
  normalizedBytes: number;
  normalizedSha256: string;
};

function sanitizeStaticSvg(
  bytes: Uint8Array,
  capture?: (sha256: string, bytes: Uint8Array) => void
): SvgProof | { state: SvgHold } {
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true })
      .decode(bytes)
      .replace(/\r\n?/gu, "\n");
    if (invalidXml.test(decoded)) reject("invalid-svg");
    const declaration =
      /^<\?xml[ \t\n]+version=(?:"1\.0"|'1\.0')(?:[ \t\n]+encoding=(?:"UTF-8"|'UTF-8'))?[ \t\n]*\?>/u;
    const body = decoded.replace(declaration, "");
    const stack: string[] = [];
    const chunks: string[] = [];
    const attrs = new Map<string, string>();
    let elements = 0;
    const options = { xmlns: true, strictEntities: true };
    const parser = sax.parser(true, options);
    parser.onerror = () => reject("invalid-svg");
    parser.ondoctype =
      parser.onsgmldeclaration =
      parser.onprocessinginstruction =
        () => reject("unsupported-svg");
    parser.onopentagstart = () => attrs.clear();
    parser.onattribute = ({ name, value }) => {
      if (attrs.has(name)) reject("invalid-svg");
      if (attrs.size >= 24) reject("svg-limit");
      attrs.set(name, value);
    };
    parser.onopentag = tag => {
      const parent = stack.at(-1);
      if (++elements > 1024 || stack.length >= 32) reject("svg-limit");
      if (
        !("uri" in tag) ||
        tag.uri !== namespace ||
        tag.prefix !== "" ||
        !geometry.has(tag.name)
      ) {
        reject("unsupported-svg");
      }
      if (parent === undefined) {
        const hasSize = attrs.has("width") && attrs.has("height");
        if (
          elements !== 1 ||
          tag.name !== "svg" ||
          attrs.get("xmlns") !== namespace ||
          (!attrs.has("viewBox") && !hasSize)
        ) {
          reject("unsupported-svg");
        }
      } else if (tag.name === "svg" || (parent !== "svg" && parent !== "g")) {
        reject("unsupported-svg");
      }
      chunks.push("<", tag.name);
      for (const name of [...attrs.keys()].sort()) {
        const value = attrs.get(name)!;
        if (!validAttribute(tag.name, name, value)) reject("unsupported-svg");
        chunks.push(" ", name, '="', escaped(value), '"');
      }
      chunks.push(">");
      stack.push(tag.name);
    };
    parser.onclosetag = () => chunks.push("</", stack.pop()!, ">");
    parser.ontext = parser.oncdata = value => {
      const parent = stack.at(-1);
      if (invalidXml.test(value)) reject("invalid-svg");
      if (parent === "title" || parent === "desc") chunks.push(escaped(value));
      else if (/[^ \t\n\r]/u.test(value)) reject("unsupported-svg");
    };
    parser.write(body).close();
    if (elements === 0 || stack.length !== 0) reject("invalid-svg");
    const output = chunks.join("");
    const normalizedBytes = Buffer.byteLength(output);
    if (normalizedBytes > 512 * 1024) reject("svg-limit");
    const normalizedSha256 = createHash("sha256").update(output).digest("hex");
    if (capture) capture(normalizedSha256, Buffer.from(output, "utf8"));
    return {
      state: "sanitized-svg",
      elementCount: elements,
      normalizedBytes,
      normalizedSha256,
    };
  } catch (error) {
    return { state: error instanceof SvgRejected ? error.state : "invalid-svg" };
  }
}

type IntakeHold = "omitted" | "unsupported-media" | "no-parse-grant" | "byte-limit";

export function verifyArchiveSvgCandidates(
  candidates: readonly ArchiveMediaCandidate[],
  capture?: CaptureDerivative
) {
  let remainingBytes = 4 * 1024 ** 2;
  let remainingScans = 128;
  function inspect(asset: ArchiveMediaCandidate): SvgProof | { state: SvgHold | IntakeHold } {
    if (asset.delivery !== "included") return { state: "omitted" };
    if (asset.mediaType !== "image/svg+xml") return { state: "unsupported-media" };
    if (!asset.parseAllowed || !asset.bytes) return { state: "no-parse-grant" };
    if (asset.bytes.length > maxBytes || asset.bytes.length > remainingBytes) {
      return { state: "byte-limit" };
    }
    if (remainingScans === 0) return { state: "svg-limit" };
    remainingBytes -= asset.bytes.length;
    remainingScans -= 1;
    return sanitizeStaticSvg(
      asset.bytes,
      capture ? (digest, normalized) => capture(asset.assetId, digest, normalized) : undefined
    );
  }
  return candidates.map(asset => ({
    assetId: asset.assetId,
    originalUrl: asset.originalUrl,
    originalSha256: asset.originalSha256,
    mediaType: asset.mediaType,
    delivery: asset.delivery,
    localUrl: null,
    ...inspect(asset),
  }));
}

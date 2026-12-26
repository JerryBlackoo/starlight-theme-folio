/** Bounded offline decode and re-encode for already authorized archive PNGs. */
import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";

import type { ArchiveMediaCandidate } from "./archive-adapter.ts";
import type { CaptureDerivative } from "./archive-media-release.ts";

type PngHold =
  | "omitted"
  | "svg-review"
  | "unsupported-media"
  | "no-parse-grant"
  | "byte-limit"
  | "pixel-limit"
  | "decode-limit"
  | "invalid-png"
  | "animation-review"
  | "decoder-unavailable"
  | "decode-review";

const maxBytes = 4 * 1024 ** 2;
const maxDimension = 4096;
const maxPixels = 4_000_000;
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

type PngHeader = { width: number; height: number } | "invalid-png" | "animation-review";

function inspectPngFraming(bytes: Uint8Array): PngHeader {
  const view = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.length < 33 || !view.subarray(0, 8).equals(signature)) return "invalid-png";
  let data = false;
  let animated = false;
  let width = 0;
  let height = 0;
  let offset = signature.length;
  for (let chunks = 0; chunks < 16_384 && offset <= view.length - 12; chunks += 1) {
    const size = view.readUInt32BE(offset);
    if (size > view.length - offset - 12) return "invalid-png";
    const kind = view.toString("latin1", offset + 4, offset + 8);
    if (!/^[a-z]{4}$/iu.test(kind)) return "invalid-png";
    const checksum = offset + 8 + size;
    if (crc32(view.subarray(offset + 4, checksum)) !== view.readUInt32BE(checksum)) {
      return "invalid-png";
    }
    if (offset === signature.length) {
      if (kind !== "IHDR" || size !== 13) return "invalid-png";
      width = view.readUInt32BE(offset + 8);
      height = view.readUInt32BE(offset + 12);
    } else if (kind === "IHDR") return "invalid-png";
    if (kind === "acTL" || kind === "fcTL" || kind === "fdAT") animated = true;
    if (kind === "IDAT") data = true;
    offset += 12 + size;
    if (kind === "IEND") {
      if (size !== 0 || offset !== view.length || !data || width === 0 || height === 0)
        return "invalid-png";
      return animated ? "animation-review" : { width, height };
    }
  }
  return "invalid-png";
}

type Decoder = typeof import("sharp").default;
type Proof = {
  readonly state: "normalized-png";
  readonly width: number;
  readonly height: number;
  readonly normalizedBytes: number;
  readonly normalizedSha256: string;
};

async function normalizePng(
  decoder: Decoder,
  bytes: Uint8Array,
  header: { width: number; height: number },
  capture?: (sha256: string, bytes: Uint8Array) => void
): Promise<Proof | { state: "decode-review" }> {
  try {
    const image = decoder(bytes, {
      failOn: "warning",
      limitInputPixels: maxPixels,
      sequentialRead: true,
    });
    const metadata = await image.metadata();
    if (
      metadata.format !== "png" ||
      metadata.width !== header.width ||
      metadata.height !== header.height ||
      (metadata.pages ?? 1) !== 1
    )
      return { state: "decode-review" };
    const { data, info } = await image
      .autoOrient()
      .toColourspace("srgb")
      .png({ compressionLevel: 6, palette: false })
      .timeout({ seconds: 5 })
      .toBuffer({ resolveWithObject: true });
    const normalizedSha256 = createHash("sha256").update(data).digest("hex");
    capture?.(normalizedSha256, data);
    return {
      state: "normalized-png",
      width: info.width,
      height: info.height,
      normalizedBytes: data.length,
      normalizedSha256,
    };
  } catch {
    return { state: "decode-review" };
  }
}

/** Call only with the owned snapshot and per-asset rights checked by F-005. */
export async function verifyArchivePngCandidates(
  candidates: readonly ArchiveMediaCandidate[],
  capture?: CaptureDerivative
) {
  let remainingBytes = 16 * 1024 ** 2;
  let remainingPixels = 12_000_000;
  let remainingDecodes = 256;
  let decoder: Promise<Decoder | null> | undefined;

  async function inspect(candidate: ArchiveMediaCandidate): Promise<Proof | { state: PngHold }> {
    if (candidate.delivery !== "included") return { state: "omitted" };
    if (candidate.mediaType === "image/svg+xml") return { state: "svg-review" };
    if (candidate.mediaType !== "image/png") return { state: "unsupported-media" };
    if (!candidate.parseAllowed || !candidate.bytes) return { state: "no-parse-grant" };
    const bytes = candidate.bytes;
    if (bytes.length > maxBytes || bytes.length > remainingBytes) return { state: "byte-limit" };
    remainingBytes -= bytes.length;
    const header = inspectPngFraming(bytes);
    if (typeof header === "string") return { state: header };
    const pixels = header.width * header.height;
    if (
      header.width > maxDimension ||
      header.height > maxDimension ||
      pixels > maxPixels ||
      pixels > remainingPixels
    )
      return { state: "pixel-limit" };
    if (remainingDecodes === 0) return { state: "decode-limit" };
    remainingPixels -= pixels;
    remainingDecodes -= 1;
    decoder ??= import("sharp").then(
      module => module.default,
      () => null
    );
    const available = await decoder;
    if (!available) return { state: "decoder-unavailable" };
    return normalizePng(available, bytes, header, (digest, normalized) => {
      capture?.(candidate.assetId, digest, normalized);
    });
  }

  const report = [];
  for (const asset of candidates) {
    report.push({
      assetId: asset.assetId,
      originalUrl: asset.originalUrl,
      originalSha256: asset.originalSha256,
      mediaType: asset.mediaType,
      delivery: asset.delivery,
      localUrl: null,
      ...(await inspect(asset)),
    });
  }
  return report;
}

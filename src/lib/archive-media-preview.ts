import sharp from "sharp";
import { fixture, hash } from "../../fixtures/archive-media-fixture.ts";
import { prepareArchiveMediaRelease } from "./archive-adapter.ts";

const diagram = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120">' +
    "<title>Rising steps</title>" +
    '<rect width="240" height="120" rx="8" fill="#dbeafe"/>' +
    '<path d="M22 94 H212 M36 84 L92 68 L148 45 L204 23" fill="none" stroke="#1e3a8a" stroke-width="7"/>' +
    '<circle cx="92" cy="68" r="7" fill="#16a34a"/><circle cx="148" cy="45" r="7" fill="#16a34a"/>' +
    "</svg>"
);

const heldDiagram = Buffer.from(
  '<svg height="120" width="240" xmlns="http://www.w3.org/2000/svg">' +
    '<rect fill="#dc2626" height="46" width="92" x="19" y="22"></rect></svg>'
);

async function createPreview() {
  const width = 240;
  const height = 120;
  const raw = Buffer.alloc(width * height * 3);
  const colors = [
    [28, 62, 88],
    [38, 132, 110],
    [236, 172, 70],
  ];
  for (let pixel = 0; pixel < width * height; pixel++) {
    const color = colors[Math.floor((pixel % width) / 80)]!;
    raw.set(color, pixel * 3);
  }
  const pngBytes = await sharp(raw, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  const { files, pin, approvalFor, releaseBytes, heldProof } = await fixture({
    pngBytes,
    svgSource: diagram,
    heldSvgSource: heldDiagram,
  });
  const approvedIds = ["asset-png", "asset-svg"] as const;
  const receipt = releaseBytes(approvedIds.map(id => approvalFor(id)));
  const release = await prepareArchiveMediaRelease(files, pin, receipt, { sha256: hash(receipt) });
  const byId = new Map(release.assets.map(row => [row.assetId, row]));
  const images = approvedIds.map(id => {
    const url = byId.get(id)?.localUrl;
    if (!url) throw new Error("Synthetic archive media fixture was held");
    return {
      url,
      format: id === "asset-png" ? "PNG" : "SVG",
      alt: id === "asset-png" ? "Three colored bands" : "Rising steps diagram",
      width,
      height,
    };
  });
  const withheld = byId.get("asset-unreleased");
  if (
    withheld?.localUrl !== null ||
    withheld.state !== "not-approved" ||
    heldProof.normalizedSha256 !== hash(heldDiagram) ||
    release.files.some(file => file.sha256 === heldProof.normalizedSha256)
  ) {
    throw new Error("Unapproved fixture media must stay held");
  }
  return { images, files: release.files, held: withheld.state };
}

let cached: ReturnType<typeof createPreview> | undefined;

export async function loadArchiveMediaPreview() {
  if (process.env.FOLIO_ARCHIVE_MEDIA_FIXTURE !== "1") return null;
  cached ??= createPreview();
  return cached;
}

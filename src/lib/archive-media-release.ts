/** In-memory release artifacts from independently approved archive derivatives. */
import type { ArchiveMediaCandidate } from "./archive-adapter.ts";
import { verifyArchivePngCandidates } from "./archive-png-proof.ts";
import { verifyArchiveSvgCandidates } from "./archive-svg-proof.ts";

export interface ArchiveDerivativeApproval {
  readonly assetId: string;
  readonly resourceVersion: string;
  readonly originalSha256: string;
  readonly normalizedSha256: string;
  readonly evidenceId: string;
  readonly profile: "normalized-png-v1" | "static-svg-v1";
  readonly redistributeDerivative: true;
}

export interface ArchiveMediaRelease {
  readonly schemaVersion: "archive-media-release/v1";
  readonly packageManifestSha256: string;
  readonly assets: readonly ArchiveDerivativeApproval[];
}

export type CaptureDerivative = (assetId: string, sha256: string, bytes: Uint8Array) => void;

type MediaArtifact = {
  localUrl: string;
  sha256: string;
  mediaType: "image/png" | "image/svg+xml";
  bytes: Uint8Array;
};

const profiles = {
  "normalized-png-v1": { mediaType: "image/png", extension: "png" },
  "static-svg-v1": { mediaType: "image/svg+xml", extension: "svg" },
} as const;
const maxOutputBytes = 16 * 1024 ** 2;

export async function materializeArchiveMedia(
  candidates: readonly ArchiveMediaCandidate[],
  release: ArchiveMediaRelease
) {
  const byId = new Map(candidates.map(candidate => [candidate.assetId, candidate]));
  const approvals = new Map(release.assets.map(entry => [entry.assetId, entry]));
  const dispositions = new Map<string, string>();
  const eligible: ArchiveMediaCandidate[] = [];
  for (const approval of release.assets) {
    const candidate = byId.get(approval.assetId);
    if (
      !candidate ||
      candidate.delivery !== "included" ||
      candidate.resourceVersion !== approval.resourceVersion ||
      candidate.originalSha256 !== approval.originalSha256 ||
      candidate.mediaType !== profiles[approval.profile].mediaType
    ) {
      dispositions.set(approval.assetId, "approval-does-not-match");
    } else if (!candidate.parseAllowed || !candidate.bytes) {
      dispositions.set(approval.assetId, "no-parse-grant");
    } else {
      eligible.push(candidate);
    }
  }
  eligible.sort((left, right) => (left.assetId < right.assetId ? -1 : 1));

  const files = new Map<string, MediaArtifact>();
  const links = new Map<string, string>();
  let used = 0;
  const capture: CaptureDerivative = (assetId, sha256, bytes) => {
    const approval = approvals.get(assetId)!;
    if (sha256 !== approval.normalizedSha256) {
      dispositions.set(assetId, "derivative-digest-mismatch");
      return;
    }
    const { mediaType, extension } = profiles[approval.profile];
    const localUrl = "/archive-media/" + sha256 + "." + extension;
    if (!files.has(localUrl)) {
      if (bytes.byteLength > maxOutputBytes - used) {
        dispositions.set(assetId, "release-byte-limit");
        return;
      }
      files.set(localUrl, { localUrl, sha256, mediaType, bytes: new Uint8Array(bytes) });
      used += bytes.byteLength;
    }
    links.set(assetId, localUrl);
    dispositions.set(assetId, "materialized");
  };

  const png = await verifyArchivePngCandidates(
    eligible.filter(candidate => candidate.mediaType === "image/png"),
    capture
  );
  const svg = verifyArchiveSvgCandidates(
    eligible.filter(candidate => candidate.mediaType === "image/svg+xml"),
    capture
  );
  for (const proof of [...png, ...svg]) {
    if (!dispositions.has(proof.assetId)) dispositions.set(proof.assetId, proof.state);
  }

  return {
    assets: candidates.map(candidate => ({
      assetId: candidate.assetId,
      originalUrl: candidate.originalUrl,
      originalSha256: candidate.originalSha256,
      resourceVersion: candidate.resourceVersion,
      delivery: candidate.delivery,
      mediaType: candidate.mediaType,
      localUrl: links.get(candidate.assetId) ?? null,
      state: dispositions.get(candidate.assetId) ?? "not-approved",
    })),
    unknownAssetIds: release.assets
      .filter(approval => !byId.has(approval.assetId))
      .map(approval => approval.assetId),
    files: [...files.values()].sort((left, right) => (left.localUrl < right.localUrl ? -1 : 1)),
  };
}

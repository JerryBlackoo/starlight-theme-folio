import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { archiveRenderFixture } from "../../fixtures/archive-render-fixture.mjs";
import { activateArchive } from "../../scripts/import-archive.mjs";
import { renderCurrentArchive } from "./archive-renderer.ts";

let prepared: ReturnType<typeof prepare> | undefined;
async function prepare() {
  // This route is explicitly an original demonstration. It never falls back
  // from a caller's missing/invalid archive to the fixture.
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "folio-render-fixture-"));
  try {
    const inputDirectory = path.join(root, "input"),
      storeDirectory = path.join(root, "store");
    await fs.mkdir(inputDirectory, { mode: 0o700 });
    await fs.mkdir(storeDirectory, { mode: 0o700 });
    const { files, pin } = archiveRenderFixture();
    for (const [name, bytes] of files) {
      const target = path.join(inputDirectory, name);
      await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
      await fs.writeFile(target, bytes, { mode: 0o600 });
    }
    const activation = await activateArchive({ inputDirectory, storeDirectory, pin });
    if (!activation || activation.status !== "ACTIVATED")
      throw new Error("Original render fixture was not activated");
    const before = await fs.readFile(path.join(storeDirectory, "current.json"));
    const result = await renderCurrentArchive({ storeDirectory });
    const after = await fs.readFile(path.join(storeDirectory, "current.json"));
    if (!before.equals(after)) throw new Error("Rendering changed the active archive");
    await fs.mkdir(".astro", { recursive: true });
    await fs.writeFile(
      ".astro/archive-render-receipt.json",
      JSON.stringify(
        {
          schemaVersion: 1,
          evidenceClass: "original-synthetic-fixture",
          pin,
          activation: activation.status,
          currentUnchanged: true,
          currentSha256: createHash("sha256").update(before).digest("hex"),
          documents: result.documents.map(row => ({
            id: row.id,
            status: row.status,
            reason: row.reason,
            bodySha256: row.bodySha256,
            bodyBytes: row.bodyBytes,
            pagefind: false,
          })),
          sourceFiles: [...files].map(([name, bytes]) => ({
            name,
            bytes: bytes.length,
            sha256: createHash("sha256").update(bytes).digest("hex"),
          })),
        },
        null,
        2
      ) + "\n"
    );
    return result;
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

export function prepareArchiveRenderFixture() {
  return (prepared ??= prepare());
}

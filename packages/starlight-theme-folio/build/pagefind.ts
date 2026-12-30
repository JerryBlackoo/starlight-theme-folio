import fs from "node:fs";

export function propagatePagefindIndexErrors(dist: URL): void {
  const runtime = new URL("./pagefind/pagefind.js", dist);
  if (!fs.existsSync(runtime)) return;

  const source = fs.readFileSync(runtime, "utf8");
  const chunkLoaders = [
    { name: "loadChunk", next: "loadFilterChunk", extension: ".pf_index" },
    { name: "loadFilterChunk", next: "_loadFragmentGroup", extension: ".pf_filter" },
  ];
  // Pagefind 1.6 evicts failed requests, then swallows their errors.
  // Let the Search page handle failed requests and retry them on the next submission.
  const swallowedError = /\.catch\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*\)(?=\s*;?\s*\}\s*$)/;
  let corrected = source;

  for (const { name, next, extension } of chunkLoaders) {
    const start = corrected.indexOf(`async ${name}(`);
    const end = corrected.indexOf(`async ${next}(`, start + 1);
    if (start < 0 || end < 0) continue;

    const loader = corrected.slice(start, end);
    if (!loader.includes(".cachedLoad(") || !loader.includes(extension)) continue;

    const repaired = loader.replace(swallowedError, "");
    if (repaired !== loader) {
      corrected = corrected.slice(0, start) + repaired + corrected.slice(end);
    }
  }

  if (corrected !== source) fs.writeFileSync(runtime, corrected);
}

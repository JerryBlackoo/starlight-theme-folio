import fs from "node:fs";

export function propagatePagefindIndexErrors(dist: URL): void {
  const runtime = new URL("./pagefind/pagefind.js", dist);
  if (!fs.existsSync(runtime)) return;

  const source = fs.readFileSync(runtime, "utf8");
  const start = source.indexOf("async loadChunk(");
  const end = source.indexOf("async loadFilterChunk(", start + 1);
  if (start < 0 || end < 0) return;

  const loadIndex = source.slice(start, end);
  // Pagefind 1.6 evicts failed index requests, then swallows their errors.
  // Keep eviction and let the Search page receive the failure instead of partial results.
  const swallowedError = /\.catch\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*\)(?=\s*;?\s*\}\s*$)/;
  if (!loadIndex.includes(".cachedLoad(") || !loadIndex.includes(".pf_index")) return;

  const corrected = loadIndex.replace(swallowedError, "");
  if (corrected !== loadIndex) {
    fs.writeFileSync(runtime, source.slice(0, start) + corrected + source.slice(end));
  }
}

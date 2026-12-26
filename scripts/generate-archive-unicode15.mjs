import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";

// This command only reads an explicitly provided local copy. It never fetches.
const sourceSha256 = "fe29a45c0882500e591140aaa5c4f5067e6a5d746806148af34400c48b9c06f9";
const sourceUrl =
  "https://github.com/unicode-org/unicodetools/blob/243a758f24ad7d9a900235c580d3ac97de8668e8/unicodetools/data/ucd/15.0.0/extracted/DerivedGeneralCategory.txt";
const output = fileURLToPath(new URL("../src/lib/archive-unicode15.ts", import.meta.url));
const args = process.argv.slice(2);
if (args.length < 1 || args.length > 2 || (args.length === 2 && args[1] !== "--check")) {
  throw new Error("Usage: node scripts/generate-archive-unicode15.mjs LOCAL_DATA_FILE [--check]");
}
const raw = await readFile(args[0]);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
if (sha(raw) !== sourceSha256) throw new Error("Unicode 15.0.0 source checksum mismatch");
const source = raw.toString("utf8");
if (!source.startsWith("# DerivedGeneralCategory-15.0.0.txt\n")) {
  throw new Error("Unexpected Unicode source version");
}
const categories = new Set([
  "Cc",
  "Cf",
  "Cn",
  "Co",
  "Cs",
  "Ll",
  "Lm",
  "Lo",
  "Lt",
  "Lu",
  "Mc",
  "Me",
  "Mn",
  "Nd",
  "Nl",
  "No",
  "Pc",
  "Pd",
  "Pe",
  "Pf",
  "Pi",
  "Po",
  "Ps",
  "Sc",
  "Sk",
  "Sm",
  "So",
  "Zl",
  "Zp",
  "Zs",
]);
// 0 = not supplied; 1 = non-printable; 2 = printable. Cover the full code-point domain.
const bitmap = new Uint8Array(0x110000);
for (const line of source.split("\n")) {
  const data = line.split("#", 1)[0].trim();
  if (!data) continue;
  const match = /^([0-9A-F]{4,6})(?:\.\.([0-9A-F]{4,6}))?\s*;\s*([A-Z][a-z])$/u.exec(data);
  if (!match || !categories.has(match[3])) throw new Error("Unexpected Unicode category row");
  const start = Number.parseInt(match[1], 16);
  const end = Number.parseInt(match[2] ?? match[1], 16);
  if (start > end || end >= bitmap.length) throw new Error("Invalid Unicode category range");
  const printable = !/^[CZ]/u.test(match[3]);
  for (let cp = start; cp <= end; cp += 1) {
    if (bitmap[cp] !== 0) throw new Error("Overlapping Unicode category ranges");
    bitmap[cp] = printable ? 2 : 1;
  }
}
if (bitmap.some(value => value === 0)) throw new Error("Incomplete Unicode category coverage");
// Python isprintable's documented exception: U+0020 SPACE is printable.
bitmap[0x20] = 2;
const ranges = [];
for (let cp = 0; cp < bitmap.length; cp += 1) {
  if (bitmap[cp] !== 2) continue;
  const start = cp;
  while (cp + 1 < bitmap.length && bitmap[cp + 1] === 2) cp += 1;
  ranges.push([start, cp]);
}
const lines = [
  "/**",
  " * Generated Unicode 15.0.0 printable repertoire for the archive contract.",
  " * Copyright © 2022 Unicode®, Inc. Data: Unicode License V3;",
  " * see licenses/unicode-15.0.0.txt and THIRD-PARTY-LICENSES.md.",
  " * Source: " + sourceUrl,
  " * SHA-256: " + sourceSha256,
  " * Regenerate with scripts/generate-archive-unicode15.mjs; do not edit ranges.",
  " * General_Category excludes C* and Z*, with the U+0020 SPACE exception.",
  " */",
  'export const ARCHIVE_UNICODE_VERSION = "15.0.0";',
  "",
  "// Inclusive sorted ranges, deliberately independent of the host ICU version.",
  "const RANGES: readonly number[] = Object.freeze([",
  ...ranges.map(([start, end]) => "0x" + start.toString(16) + ", 0x" + end.toString(16) + ","),
  "]);",
  "",
  "export function isArchivePrintable(value: string): boolean {",
  "  for (const character of value) {",
  "    const code = character.codePointAt(0)!;",
  "    let low = 0;",
  "    let high = RANGES.length / 2 - 1;",
  "    let found = false;",
  "    while (low <= high) {",
  "      const middle = (low + high) >>> 1;",
  "      if (code < RANGES[middle * 2]!) high = middle - 1;",
  "      else if (code > RANGES[middle * 2 + 1]!) low = middle + 1;",
  "      else {",
  "        found = true;",
  "        break;",
  "      }",
  "    }",
  "    if (!found) return false;",
  "  }",
  "  return true;",
  "}",
];
const generated = await prettier.format(lines.join("\n"), {
  ...(await prettier.resolveConfig(output)),
  filepath: output,
});
if (args[1] === "--check") {
  if ((await readFile(output, "utf8")) !== generated)
    throw new Error("Generated Unicode table differs");
} else {
  await writeFile(output, generated);
}
const oracle = Uint8Array.from(bitmap, value => Number(value === 2));
console.log(
  JSON.stringify({
    unicodeVersion: "15.0.0",
    sourceSha256,
    ranges: ranges.length,
    printableCodePoints: oracle.reduce((sum, value) => sum + value, 0),
    classificationSha256: sha(oracle),
    checked: args[1] === "--check",
  })
);

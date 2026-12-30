import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Astro copies public HTML to its ordinary build output. Pagefind then
// indexes these pages alongside the application without a mocked provider.
const root = "public/_folio-test";
await mkdir(root, { recursive: true });
const corpus = join(root, "search-pagination");
await mkdir(corpus);
const tracks = ["Bridge", "Harbor", "Meadow"];

for (let number = 1; number <= 21; number++) {
  const label = String(number).padStart(2, "0");
  const track = tracks[Math.floor((number - 1) / 7)];
  const material = number % 2 === 0 ? "Wood" : "Paper";
  const directory = join(corpus, label);
  await mkdir(directory);
  const title = `Copper Kite Workshop note ${label}`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta data-pagefind-filter="workshop-track[content]" content="${track}">
    <meta data-pagefind-filter="workshop-material[content]" content="${material}">
    <title>${title}</title>
  </head>
  <body>
    <main data-pagefind-body>
      <h1>${title}</h1>
      <p>Record the sample measurements for workshop station ${label}.</p>
    </main>
  </body>
</html>
`;
  await writeFile(join(directory, "index.html"), html, { flag: "wx" });
}

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Astro copies public HTML to its ordinary build output. Pagefind then
// indexes these pages alongside the application without a mocked provider.
const root = "public/_folio-test";
await mkdir(root, { recursive: true });
const corpus = join(root, "search-pagination");
await mkdir(corpus);

for (let number = 1; number <= 21; number++) {
  const label = String(number).padStart(2, "0");
  const directory = join(corpus, label);
  await mkdir(directory);
  const title = `Copper Kite Workshop note ${label}`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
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

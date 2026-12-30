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

const chineseCorpus = "public/zh-cn/_folio-test/search-chinese";
await mkdir(chineseCorpus, { recursive: true });
const pendulumSupports = ["铜座", "木座", "石座"];
const chineseNotes = [
  ["salt-a", "岩盐校准记录甲", "把岩盐放在左侧的样品盘内，记录天平归零后的读数。"],
  ["salt-b", "岩盐校准记录乙", "用不同砝码核对岩盐校准的第二组读数。"],
  ["cloud", "云层观测记录", "使用方格纸记录清晨的云量和风向。"],
  ...Array.from({ length: 21 }, (_, index) => {
    const label = String(index + 1).padStart(2, "0");
    return [
      `pendulum-${label}`,
      `松脂摆锤记录 ${label}`,
      `记录第 ${label} 个样品的摆动周期。`,
      pendulumSupports[Math.floor(index / 7)],
    ];
  }),
];
for (const [slug, title, description, support] of chineseNotes) {
  const directory = join(chineseCorpus, slug);
  await mkdir(directory);
  const filter = support
    ? `<meta data-pagefind-filter="摆锤支架[content]" content="${support}">`
    : "";
  const html = `<!doctype html>
<html lang="zh-CN">
  <head><meta charset="utf-8">${filter}<title>${title}</title></head>
  <body>
    <main data-pagefind-body>
      <h1>${title}</h1>
      <p>${description}</p>
    </main>
  </body>
</html>
`;
  await writeFile(join(directory, "index.html"), html, { flag: "wx" });
}

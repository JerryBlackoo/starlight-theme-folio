import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const report = process.env.FOLIO_WORD_REPORT;
const entry = process.env.FOLIO_BROWSER_ENTRY;
if (!report || !entry)
  throw new Error("Explicit local report and installed browser harness required");
const { chromium } = await import(pathToFileURL(entry).href);
await mkdir(report, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://127.0.0.1:4385/fixtures/word-atlas/");
  const root = page.locator("[data-folio-word-atlas]");
  const progress = root.locator("[data-folio-word-progress]");
  const plan = root.locator("[data-folio-word-plan]");
  const input = root.getByRole("searchbox", { name: "检索单词或释义" });
  await root.getByRole("button", { name: /14 天/ }).click();
  assert.match(await plan.textContent(), /14 天，每日 40 分钟/);
  await root.getByRole("button", { name: "应用词汇", exact: true }).click();
  await input.fill("steady");
  const current = root.locator("[data-folio-word-current]");
  assert.equal(await current.textContent(), "steady");
  await root.getByRole("button", { name: "显示释义", exact: true }).click();
  const definition = root.locator("[data-folio-word-definition]");
  await definition.waitFor({ state: "visible" });
  assert.match(await definition.textContent(), /稳定的/);
  await root.getByRole("button", { name: "已掌握", exact: true }).click();
  assert.match(await progress.textContent(), /已掌握 1 \/ 3/);
  await root.getByRole("button", { name: "撤销评级", exact: true }).click();
  assert.match(await progress.textContent(), /已掌握 0 \/ 3/);
  await root.getByRole("button", { name: "稍后复习", exact: true }).click();
  assert.match(await progress.textContent(), /待复习 1/);
  await page.screenshot({ path: join(report, "word-atlas.png") });
  await input.fill("zz-no-sample-word");
  assert.match(await current.textContent(), /没有匹配/);
  await page.reload();
  await page.waitForFunction(() =>
    document.querySelector("[data-folio-word-progress]")?.textContent?.includes("待复习 1")
  );
  assert.match(await plan.textContent(), /14 天，每日 40 分钟/);
  assert.equal(
    await root.getByRole("button", { name: "应用词汇", exact: true }).getAttribute("aria-pressed"),
    "true"
  );
  process.stdout.write("Sample book, goal, search, reveal, mark, undo and local reload passed\n");
} finally {
  await browser.close();
}

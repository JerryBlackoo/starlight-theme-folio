import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const report = process.env.FOLIO_SPECIALTY_REPORT;
const entry = process.env.FOLIO_BROWSER_ENTRY;
if (!report || !entry)
  throw new Error("Explicit local report and installed browser harness required");
const { chromium } = await import(pathToFileURL(entry).href);
await mkdir(report, { recursive: true });
const browser = await chromium.launch({ headless: true });
const origin = "http://127.0.0.1:4390";
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(origin + "/fixtures/specialty-adapters/");
  const supported = page.locator("[data-folio-specialty=local]");
  const references = page.locator("[data-folio-specialty=reference-only]");
  const unknown = page.locator("[data-folio-specialty=unsupported]");
  assert.equal(await supported.count(), 3);
  assert.deepEqual(
    await supported.locator("a").evaluateAll(links => links.map(a => a.getAttribute("href"))),
    ["/fixtures/visual-study/", "/fixtures/word-atlas/", "/fixtures/recitation/"]
  );
  assert.equal(await references.count(), 2);
  assert.deepEqual(await references.locator("code").allTextContents(), [
    "/lab/",
    "/lab/chapter-2/",
  ]);
  assert.equal(await references.locator("a, iframe, script").count(), 0);
  assert.equal(await unknown.count(), 1);
  assert.equal(await unknown.locator("a, iframe, script").count(), 0);
  assert.match(await unknown.textContent(), /不支持/);
  await page.screenshot({ path: join(report, "specialty-adapters.png"), fullPage: true });
  for (const [route, marker] of [
    ["/fixtures/visual-study/", "[data-folio-study-visuals]"],
    ["/fixtures/word-atlas/", "[data-folio-word-atlas]"],
    ["/fixtures/recitation/", "[data-folio-recite]"],
  ]) {
    await supported.locator(`a[href="${route}"]`).click();
    await page.waitForURL(origin + route);
    assert.equal(new URL(page.url()).pathname, route);
    await page.locator(marker).waitFor({ state: "visible" });
    await page.goto(origin + "/fixtures/specialty-adapters/");
  }
  process.stdout.write("Actual local adapter navigation and inert unsupported fallback passed\n");
} finally {
  await browser.close();
}

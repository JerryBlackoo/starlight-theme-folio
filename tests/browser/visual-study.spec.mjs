import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const report = process.env.FOLIO_VISUAL_STUDY_REPORT;
const entry = process.env.FOLIO_BROWSER_ENTRY;
if (!report || !entry)
  throw new Error("Explicit local report and installed browser harness required");
const { chromium } = await import(pathToFileURL(entry).href);
await mkdir(report, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await page.goto("http://127.0.0.1:4384/fixtures/visual-study/");
  const root = page.locator("[data-folio-study-visuals]");
  const map = root.locator("[data-folio-mindmap]");
  await map.scrollIntoViewIfNeeded();
  await map.locator(".folio-mm-canvas svg").first().waitFor({ state: "visible" });
  const zoom = map.locator(".folio-mm-zoom-label");
  const before = await zoom.textContent();
  await map.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.waitForFunction(
    old => document.querySelector(".folio-mm-zoom-label")?.textContent !== old,
    before
  );
  assert.notEqual(await zoom.textContent(), before);
  await map.getByRole("button", { name: "Fit view", exact: true }).click();

  const accordion = root.locator("[data-kit-accordion]");
  const first = accordion.locator("details").filter({ hasText: "理解" });
  const second = accordion.locator("details").filter({ hasText: "练习" });
  assert.equal(await first.getAttribute("open"), "");
  await second.locator("summary").click();
  await page.waitForFunction(
    () =>
      document.querySelectorAll("[data-kit-accordion] details[open]").length === 1 &&
      !!document.querySelector("[data-kit-accordion] details:nth-child(2)[open]")
  );
  assert.equal(await first.getAttribute("open"), null);
  assert.equal(await second.getAttribute("open"), "");

  const table = root.getByRole("table", { name: "Original weekly practice" });
  await table.locator('td[colspan="2"]').waitFor({ state: "visible" });
  await root.locator('[data-folio-study-visual-hold="media-hold"]').waitFor({ state: "visible" });
  await root.locator('[data-folio-study-visual-hold="unsupported"]').waitFor({ state: "visible" });
  assert.equal(await root.locator("iframe").count(), 0);

  const diagram = page.locator("[data-folio-mermaid]");
  await diagram.scrollIntoViewIfNeeded();
  await diagram.locator("[data-folio-mermaid-viewport] svg").waitFor({ state: "visible" });
  assert.equal(await diagram.locator(".folio-mermaid-error-box").count(), 0);
  await page.screenshot({ path: join(report, "visual-study.png"), fullPage: true });
  process.stdout.write(
    "Mindmap zoom, exclusive Kit fold, merged table, safe fallback and chart passed\n"
  );
} finally {
  await browser.close();
}

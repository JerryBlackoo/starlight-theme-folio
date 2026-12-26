import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const report = process.env.FOLIO_QUESTION_REPORT;
const entry = process.env.FOLIO_BROWSER_ENTRY;
if (!report || !entry)
  throw new Error("Explicit local report and installed browser harness required");
const { chromium } = await import(pathToFileURL(entry).href);
await mkdir(report, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const base = "http://127.0.0.1:4383";
  await page.goto(base + "/fixtures/question-search/");
  const input = page.getByRole("searchbox", { name: "题目关键词 / Question search" });
  const results = page.locator("[data-folio-question-results] li");
  const resultLinks = results.getByRole("link");
  const status = page.locator("[data-folio-question-status]");
  const query = async (value, count) => {
    await input.fill(value);
    await input.press("Enter");
    await page.waitForFunction(
      n => document.querySelectorAll("[data-folio-question-results] li").length === n,
      count
    );
    assert.equal(await results.count(), count);
  };
  await query("函数", 2);
  await query("2027", 1);
  await query("no match synthetic fixture", 0);
  assert.match(await status.textContent(), /没有匹配/);
  await query("(x-1)(x+1)", 1);
  assert.match(await resultLinks.first().getAttribute("href"), /#question-factored-one$/);
  await query("x^2 - 1", 1);
  assert.match(await resultLinks.first().getAttribute("href"), /#question-expanded-one$/);
  await page.screenshot({ path: join(report, "question-search.png") });
  await resultLinks.first().click();
  await page.waitForURL("**/fixtures/question-bank/#question-expanded-one");
  const anchor = page.locator("#question-expanded-one");
  await anchor.waitFor({ state: "visible" });
  assert.match(await anchor.textContent(), /展开式/);
  await page.reload();
  await anchor.waitFor({ state: "visible" });
  assert.match(page.url(), /#question-expanded-one$/);
  await page.screenshot({ path: join(report, "question-anchor.png") });
  await page.goto(base + "/search/");
  await page
    .getByRole("searchbox", { name: "Search this site", exact: true })
    .waitFor({ state: "visible" });
  process.stdout.write(
    "Basic browser search, no-match, formula contrast and persistent deep link passed\n"
  );
} finally {
  await browser.close();
}

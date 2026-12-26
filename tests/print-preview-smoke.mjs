/** F-032: real loopback print-media smoke using the original public synthetic fixture only.
 * Run against the built or running learning-site candidate with the pinned Playwright harness installed.
 * This is not a private-content renderer or a physical-printer/PDF-export command.
 */
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { isPrintableEntry } from "../packages/starlight-theme-folio/print/index.ts";

const origin = new URL(process.env.FOLIO_PRINT_SMOKE_ORIGIN ?? "http://127.0.0.1:4321");
assert.equal(origin.protocol, "http:");
assert.equal(origin.hostname, "127.0.0.1");
assert.ok(
  origin.port &&
    !origin.username &&
    !origin.password &&
    origin.pathname === "/" &&
    !origin.search &&
    !origin.hash,
  "Use an isolated loopback learning-site fixture."
);

assert.equal(isPrintableEntry({ printable: true }), true);
for (const data of [
  {},
  { printable: false },
  { printable: true, draft: true },
  { printable: true, contentPassword: "synthetic-denied" },
]) {
  assert.equal(isPrintableEntry(data), false);
}

const browser = await chromium.launch({
  ...(process.env.FOLIO_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.FOLIO_CHROMIUM_EXECUTABLE }
    : {}),
  headless: true,
});
const route = "/print/fixtures/reading/";
async function fixturePage(javaScriptEnabled) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 880 },
    javaScriptEnabled,
  });
  await context.route("**/*", request => {
    const url = new URL(request.request().url());
    return url.origin === origin.origin ? request.continue() : request.abort();
  });
  const page = await context.newPage();
  const response = await page.goto(new URL(route, origin).href, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200);
  await page.locator("#article").waitFor({ state: "visible" });
  return page;
}

async function assertPaper(page, answerVisible) {
  await page.emulateMedia({ media: "print" });
  const details = page.locator("#article details[data-answer]").first();
  assert.equal(await details.isVisible(), answerVisible);
  assert.equal(await page.locator(".print-screen-only").first().isVisible(), false);
  assert.equal(await page.locator(".print-doc-title").isVisible(), true);
  assert.equal(await page.locator("#article math").first().isVisible(), true);
  assert.equal(await page.locator("#article table").first().isVisible(), true);
  assert.equal(
    await page
      .locator("#article h2")
      .first()
      .evaluate(e => getComputedStyle(e).breakAfter),
    "avoid"
  );
}

async function selectAnswerMode(page, mode) {
  await page.emulateMedia({ media: "screen" });
  const toggle = page.locator("#print-settings-open");
  // The existing runtime opens the drawer on initialization. Clicking an
  // already open toggle would close it instead of exposing the answer modes.
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  const tab = page.locator(`#print-answer-tabs [data-answers='${mode}']`);
  await tab.waitFor({ state: "visible" });
  await tab.click();
}

try {
  const noScript = await fixturePage(false);
  const folded = noScript.locator("#article details[data-answer]").first();
  assert.equal(await folded.getAttribute("open"), null, "Source disclosure starts folded.");
  assert.equal(await folded.isVisible(), true, "Screen preview retains its disclosure control.");
  await assertPaper(noScript, false);
  await noScript.context().close();
  process.stdout.write("PASS: native folded print without JavaScript.\n");

  const page = await fixturePage(true);
  await page.locator("#print-root[data-print-shell-init='1']").waitFor();
  await selectAnswerMode(page, "closed");
  await page.locator("#article[data-print-answers='closed']").waitFor();
  await assertPaper(page, false);
  if (process.env.FOLIO_PRINT_SCREENSHOT) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: process.env.FOLIO_PRINT_SCREENSHOT, fullPage: true });
  }

  await selectAnswerMode(page, "open");
  await page.locator("#article details[data-answer][open]").waitFor();
  await assertPaper(page, true);
  assert.equal(
    await page
      .locator("#article details[data-answer]")
      .getByText("The sum is five.", { exact: true })
      .isVisible(),
    true
  );

  const unavailable = await page.goto(new URL("/print/fixtures/archive/doc-math/", origin).href);
  assert.equal(unavailable?.status(), 404, "Public archive wire has no print permission.");
  const nonPrintable = await page.goto(new URL("/print/index/", origin).href);
  assert.equal(nonPrintable?.status(), 404, "Entry without printable permission is not generated.");
  process.stdout.write(
    "PASS: native folded print fallback, explicit answer modes, paper navigation/MathML/table, and denied routes.\n"
  );
} finally {
  await browser.close();
}

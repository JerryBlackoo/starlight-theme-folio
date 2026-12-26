import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const report = process.env.FOLIO_RECITATION_REPORT;
const entry = process.env.FOLIO_BROWSER_ENTRY;
if (!report || !entry)
  throw new Error("Explicit local report and installed browser harness required");
const { chromium } = await import(pathToFileURL(entry).href);
await mkdir(report, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://127.0.0.1:4386/fixtures/recitation/");
  const root = page.locator("[data-folio-recite]");
  const sentence = root.locator("[data-folio-recite-sentence]");
  const position = root.locator("[data-folio-recite-position]");
  const status = root.locator("[data-folio-recite-status]");
  const play = root.locator("[data-folio-recite-play]");
  const pause = root.locator("[data-folio-recite-pause]");
  const stop = root.locator("[data-folio-recite-stop]");
  await page.waitForFunction(
    () => !document.querySelector("[data-folio-recite-status]")?.textContent?.startsWith("检查")
  );
  await root.getByRole("button", { name: "下一句", exact: true }).click();
  assert.match(await position.textContent(), /第 2 \/ 3 句/);
  assert.match(await sentence.textContent(), /交流意见/);
  await root.getByRole("button", { name: "学习与反思（自创论述）", exact: true }).click();
  await root.getByRole("button", { name: "下一句", exact: true }).click();
  await root.getByRole("button", { name: "1.2 倍速", exact: true }).click();
  assert.match(await sentence.textContent(), /不同意见/);
  await page.reload();
  await page.waitForFunction(() =>
    document.querySelector("[data-folio-recite-position]")?.textContent?.includes("第 2 / 3 句")
  );
  assert.equal(
    await root.getByRole("button", { name: "1.2 倍速", exact: true }).getAttribute("aria-pressed"),
    "true"
  );
  assert.match(await sentence.textContent(), /不同意见/);
  // Observe actual headless browser capability. No fake voices, audio capture or audio claim.
  const mode = await root.getAttribute("data-folio-local-voice");
  if (mode === "ready") {
    assert.equal(await play.isEnabled(), true);
    await play.click();
    if (await pause.isEnabled()) await pause.click();
    if (await stop.isEnabled()) await stop.click();
    assert.equal(await stop.isEnabled(), false);
  } else {
    assert.equal(mode, "unavailable");
    assert.equal(await play.isEnabled(), false);
    assert.equal(await pause.isEnabled(), false);
    assert.equal(await stop.isEnabled(), false);
    assert.match(await status.textContent(), /本地中文语音.*手动逐句跟读/);
  }
  process.stdout.write(`Actual local voice capability: ${mode} ; audible output not captured\n`);
  await page.screenshot({ path: join(report, "recitation.png") });
  await page.goto("http://127.0.0.1:4386/fixtures/reading/");
  assert.equal(await root.count(), 0);
  process.stdout.write("Sentence navigation, speed, local restore and safe capability passed\n");
} finally {
  await browser.close();
}

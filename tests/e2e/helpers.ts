import { test as base, expect, type Page, type TestInfo } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

type Traffic = { externalRequests: string[]; pageErrors: string[] };

export const test = base.extend<{ traffic: Traffic }>({
  traffic: [
    async ({ context, page }, use) => {
      const traffic: Traffic = { externalRequests: [], pageErrors: [] };
      page.on("pageerror", error => traffic.pageErrors.push(error.message));
      await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin === "http://127.0.0.1:4173" || ["data:", "blob:"].includes(url.protocol)) {
          await route.continue();
        } else {
          traffic.externalRequests.push(url.origin);
          await route.abort("blockedbyclient");
        }
      });
      await use(traffic);
      expect(traffic.externalRequests, "Fixture must use only its own origin").toEqual([]);
      expect(traffic.pageErrors, "Fixture must have no uncaught browser errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export function palette(testInfo: TestInfo): "gray" | "dark" {
  return testInfo.project.name.endsWith("-dark") ? "dark" : "gray";
}

export async function choosePalette(page: Page, value: "gray" | "dark"): Promise<void> {
  const trigger = page.locator("[data-folio-theme-trigger]");
  await trigger.click();
  await expect(page.locator("[data-folio-theme-menu]")).toBeVisible();
  await page.locator(`[data-folio-theme-option="${value}"]`).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", value);
  await expect(page.locator("[data-folio-theme-menu]")).toBeHidden();
  await expect(trigger).toBeFocused();
}

export async function capture(
  page: Page,
  testInfo: TestInfo,
  featureId: string,
  phase: string,
  { fullPage = true }: { fullPage?: boolean } = {}
): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
  const name = `${featureId}-${phase}`;
  const screenshotPath = testInfo.outputPath(`${name}.png`);
  const bytes = await page.screenshot({
    path: screenshotPath,
    fullPage,
    animations: "disabled",
    caret: "hide",
  });
  const fixturePaths = [
    "astro.config.mjs",
    "src/content.config.ts",
    "src/content/docs/index.mdx",
    "src/content/docs/fixtures/reading.mdx",
  ];
  const fixtureHashes: Record<string, string> = {};
  for (const path of fixturePaths) {
    fixtureHashes[path] = createHash("sha256")
      .update(await readFile(path))
      .digest("hex");
  }
  const require = createRequire(import.meta.url);
  const metadata = {
    schemaVersion: 1,
    featureId,
    phase,
    project: testInfo.project.name,
    sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    fixtureHashes,
    url: page.url(),
    viewport: page.viewportSize(),
    scroll,
    theme: await page.locator("html").getAttribute("data-theme"),
    browserVersion: page.context().browser()?.version(),
    playwrightVersion: require("@playwright/test/package.json").version as string,
    nodeVersion: process.version,
    capturedAt: new Date().toISOString(),
    screenshot: {
      name: `${name}.png`,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      area: fullPage ? "full-page" : "viewport",
    },
    stabilization: { reducedMotion: "reduce", animations: "disabled-for-capture", fontReady: true },
    evidenceClass: "original-synthetic-fixture",
    acceptance: "Requires independent image and assertion review; not reference equivalence",
  };
  const metadataPath = testInfo.outputPath(`${name}.json`);
  await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);
  await testInfo.attach(name, { path: screenshotPath, contentType: "image/png" });
  await testInfo.attach(`${name}-metadata`, {
    path: metadataPath,
    contentType: "application/json",
  });
}

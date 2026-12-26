import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, capture, choosePalette, palette } from "../e2e/helpers";

test("@F042.capture synthetic three-stage evidence", async ({ page }, testInfo) => {
  const root = process.env.FOLIO_VISUAL_ROOT!;
  const phase = process.env.FOLIO_CAPTURE_PHASE!;
  const steps: { id: string; status: "passed"; completedAt: string }[] = [];
  const passed = (id: string) =>
    steps.push({ id, status: "passed", completedAt: new Date().toISOString() });
  const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  expect(sourceCommit).toBe(process.env.FOLIO_EXPECTED_SOURCE_COMMIT);
  expect(
    execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { encoding: "utf8" })
  ).toBe("");
  const harnessDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const harnessCommit = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: harnessDirectory,
    encoding: "utf8",
  }).trim();
  expect(harnessCommit).toBe(process.env.FOLIO_HARNESS_COMMIT);
  passed("source-ready");

  await page.goto("/fixtures/reading/");
  await expect(page).toHaveURL("http://127.0.0.1:4173/fixtures/reading/");
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
  const prose = page.locator(".sl-markdown-content");
  await expect(prose.getByText("What is the sum of two and three?", { exact: true })).toBeVisible();
  await expect(prose.locator("math").first()).toBeVisible();
  await expect(prose.getByRole("columnheader")).toHaveText(["Sample", "Value"]);
  await expect(prose.getByRole("cell")).toHaveText(["A", "2", "B", "3"]);
  await expect(
    prose.getByText("All content on this page is an original synthetic fixture.", { exact: true })
  ).toBeVisible();
  passed("route-ready");
  await choosePalette(page, palette(testInfo));
  passed("theme-selected");

  const answer = page.locator("details[data-answer]");
  await expect(answer).not.toHaveAttribute("open", /.*/);
  await answer.locator("summary").click();
  await expect(answer.getByText("The sum is five.", { exact: true })).toBeVisible();
  await answer.locator("summary").click();
  await expect(answer).not.toHaveAttribute("open", /.*/);
  passed("answer-opened-closed");

  const footer = page.locator("footer.folio-footer");
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toBeInViewport();
  await expect(footer).toContainText("Learning Site Fixture");
  await expect(footer).toContainText("Powered by Starlight Folio");
  passed("footer-scrolled");
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  });
  await expect
    .poll(() => page.evaluate(() => ({ x: scrollX, y: scrollY })))
    .toEqual({ x: 0, y: 0 });
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeInViewport();
  passed("capture-origin");
  await capture(page, testInfo, "F042.capture", phase);
  passed("stable-capture");

  const environment = await page.evaluate(() => ({
    deviceScaleFactor: devicePixelRatio,
    locale: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }));
  expect(environment).toEqual({ deviceScaleFactor: 1, locale: "en-US", timezone: "UTC" });
  const name = `F042.capture-${phase}`;
  const metadataPath = testInfo.outputPath(`${name}.json`);
  const custody = {
    schemaVersion: 1,
    runId: process.env.FOLIO_VISUAL_RUN_ID,
    phase,
    sourceCommit,
    harnessCommit,
    originalMetadataPath: relative(root, metadataPath),
    metadataSha256: createHash("sha256")
      .update(await readFile(metadataPath))
      .digest("hex"),
    referenceKind: "synthetic-baseline",
    rights: {
      publication: "public-synthetic-only",
      content: "original-synthetic-fixture",
      assets: "repository-licensed-assets",
      licenseRegister: "THIRD-PARTY-LICENSES.md",
    },
    redaction: {
      applied: false,
      reason: "Original synthetic content; no private records or external reference capture",
    },
    environment,
    steps,
  };
  const path = testInfo.outputPath(`${name}-custody.json`);
  await writeFile(path, `${JSON.stringify(custody, null, 2)}\n`, { flag: "wx" });
  await testInfo.attach(`${name}-custody`, { path, contentType: "application/json" });
});

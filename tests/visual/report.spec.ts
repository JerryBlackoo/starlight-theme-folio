// Register the unchanged F042 real-operation test. These hooks add diagnostic
// evidence; the reference/before/after assertions and capture implementation stay intact.
import "./capture.spec";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { test, expect, capture } from "../e2e/helpers";
import { LAYOUT_STYLE } from "../../scripts/visual-report.mjs";

const operationStarts = new Map<string, string>();

test.beforeEach(async ({ page }, testInfo) => {
  operationStarts.set(testInfo.testId, new Date().toISOString());
  const phase = process.env.FOLIO_REPORT_SCENARIO!;
  if (!["layout-defect", "interaction-defect"].includes(phase)) return;
  await page.addInitScript(
    ({ phase: kind, style }) => {
      document.addEventListener(
        "DOMContentLoaded",
        () => {
          document.documentElement.dataset.folioTestFault = kind;
          if (kind === "layout-defect") {
            const node = document.createElement("style");
            node.id = "folio-test-layout-fault";
            node.textContent = style;
            document.head.append(node);
          } else {
            document.documentElement.dataset.folioBlockedClicks = "0";
            document
              .querySelector("details[data-answer] > summary")!
              .addEventListener("click", event => {
                event.preventDefault();
                document.documentElement.dataset.folioBlockedClicks = String(
                  Number(document.documentElement.dataset.folioBlockedClicks) + 1
                );
              });
          }
        },
        { once: true }
      );
    },
    { phase, style: LAYOUT_STYLE }
  );
});

test.afterEach(async ({ page }, testInfo) => {
  const phase = process.env.FOLIO_REPORT_SCENARIO!;
  const root = process.env.FOLIO_REPORT_ROOT!;
  const status = testInfo.status;
  const operationStartedAt = operationStarts.get(testInfo.testId);
  if (!operationStartedAt) throw new Error("Missing actual operation start timestamp");
  if (phase === "interaction-defect") {
    // Preserve the original failed answer assertion, then capture its actual
    // closed state. No catch/relabel of that assertion or test.fail annotation.
    await expect(page.locator("details[data-answer]")).not.toHaveAttribute("open", /.*/);
    const footer = page.locator("footer.folio-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await expect
      .poll(() => page.evaluate(() => ({ x: scrollX, y: scrollY })))
      .toEqual({ x: 0, y: 0 });
    await capture(page, testInfo, "F042.capture", phase);
  }
  const name = `F042.capture-${phase}`;
  const originalMetadataPath = testInfo.outputPath(`${name}.json`);
  const rawMetadata = await readFile(originalMetadataPath);
  const metadata = JSON.parse(rawMetadata.toString("utf8"));
  const state = await page.evaluate(() => {
    const selectors = {
      header: "header",
      main: "main",
      prose: ".sl-markdown-content",
      answer: "details[data-answer]",
      footer: "footer.folio-footer",
    };
    const geometry = Object.fromEntries(
      Object.entries(selectors).map(([name, selector]) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        return [
          name,
          Object.fromEntries(
            ["x", "y", "width", "height"].map(key => [
              key,
              Math.round((rect[key as keyof DOMRect] as number) * 1000) / 1000,
            ])
          ),
        ];
      })
    );
    const body = getComputedStyle(document.body),
      prose = getComputedStyle(document.querySelector(".sl-markdown-content")!);
    const fontResources = performance
      .getEntriesByType("resource")
      .map(entry => entry.name)
      .filter(name => /\.woff2(?:\?|$)/.test(name));
    const loadedFonts = [...document.fonts]
      .filter(font => font.status === "loaded")
      .map(font => ({
        family: font.family,
        style: font.style,
        weight: font.weight,
        stretch: font.stretch,
      }))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const fault = document.documentElement.dataset.folioTestFault;
    return {
      geometry,
      loadedFonts,
      fontResources: [...new Set(fontResources)].sort(),
      tokens: {
        background: body.backgroundColor,
        color: body.color,
        fontFamily: body.fontFamily,
        fontSize: body.fontSize,
        lineHeight: body.lineHeight,
        prosePaddingTop: prose.paddingTop,
      },
      answerOpen: document.querySelector("details[data-answer]")!.hasAttribute("open"),
      injection:
        fault === "layout-defect"
          ? { kind: fault, style: document.getElementById("folio-test-layout-fault")!.textContent }
          : fault === "interaction-defect"
            ? {
                kind: fault,
                blockedClicks: Number(document.documentElement.dataset.folioBlockedClicks),
              }
            : null,
      environment: {
        deviceScaleFactor: devicePixelRatio,
        locale: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    };
  });
  const fontResources = [];
  for (const url of state.fontResources) {
    const source = new URL(url);
    expect(source.origin).toBe("http://127.0.0.1:4173");
    const file = join(process.cwd(), "dist", decodeURIComponent(source.pathname));
    const bytes = await readFile(file);
    fontResources.push({
      sha256: createHash("sha256").update(bytes).digest("hex"),
      bytes: bytes.length,
    });
  }
  fontResources.sort((a, b) => a.sha256.localeCompare(b.sha256));
  const analysis = {
    schemaVersion: 1,
    featureIds: ["F043.layout", "F043.interaction"],
    runId: process.env.FOLIO_VISUAL_RUN_ID,
    phase,
    sourceCommit: metadata.sourceCommit,
    harnessCommit: process.env.FOLIO_HARNESS_COMMIT,
    testStatus: status,
    operationStartedAt,
    operationCompletedAt: new Date().toISOString(),
    contentAssertions:
      phase === "interaction-defect" && status === "failed" ? "answer-visibility-failed" : "passed",
    originalMetadataPath: relative(root, originalMetadataPath),
    metadataSha256: createHash("sha256").update(rawMetadata).digest("hex"),
    ...state,
    fontResources,
    environment: {
      ...state.environment,
      platform: process.platform,
      osReleaseSha256: createHash("sha256")
        .update(await readFile("/etc/os-release"))
        .digest("hex"),
    },
    rights: {
      publication: "public-synthetic-only",
      content: "original-synthetic-fixture",
      assets: "repository-licensed-assets",
    },
    repair: {
      mechanism: "fresh browser context without fault injection",
      applicationFilesModified: false,
      maskingOrCropping: false,
    },
  };
  const output = join(dirname(originalMetadataPath), `F043.analysis-${phase}.json`);
  await writeFile(output, `${JSON.stringify(analysis, null, 2)}\n`, { flag: "wx" });
  await testInfo.attach(`F043.analysis-${phase}`, {
    path: output,
    contentType: "application/json",
  });
});

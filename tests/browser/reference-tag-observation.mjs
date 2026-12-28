import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const index = new URL("https://bu.cnies.org/tags/");
const detail = new URL("线性代数/", index);
const documentPaths = new Set([index.pathname, detail.pathname]);
const tagLinks = "main a[href]:not([download])";
const viewport = { width: 390, height: 844 };

async function capture(page, phase) {
  const measurements = await page.evaluate(
    ({ indexPath, detailUrl }) => {
      const main = document.querySelector("main");
      const links = Array.from(main?.querySelectorAll("a[href]") ?? []);
      const paths = links
        .filter(anchor => anchor.origin === location.origin)
        .map(anchor => anchor.pathname);
      const selected = links.find(anchor => anchor.href === detailUrl);
      const indexPage = location.pathname === indexPath;
      const label = indexPage
        ? selected?.textContent
        : main?.querySelector("h1")?.parentElement?.textContent;
      const badge = label?.match(/(\d+)\s*篇/);
      const theme = document.documentElement.getAttribute("data-theme");
      const countPaths = prefix => {
        return new Set(paths.filter(p => p.startsWith(prefix) && p !== prefix)).size;
      };
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        documentWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        scrollY: Math.round(window.scrollY),
        actualTheme: ["gray", "light", "dark", "cream", "green", "system"].includes(theme)
          ? theme
          : null,
        darkPreference: window.matchMedia("(prefers-color-scheme: dark)").matches,
        tagLinks: indexPage ? countPaths(indexPath) : null,
        articleLinks: indexPage ? null : countPaths("/posts/"),
        declaredCount: badge ? Number(badge[1]) : null,
        selectedTagFocused: Boolean(selected && selected === document.activeElement),
        selectedTagFocusVisible: Boolean(
          selected && selected === document.activeElement && selected.matches(":focus-visible")
        ),
      };
    },
    { indexPath: index.pathname, detailUrl: detail.href }
  );
  const png = await page.screenshot({ animations: "disabled", timeout: 8000 });
  return {
    phase,
    ...measurements,
    frame: {
      width: png.readUInt32BE(16),
      height: png.readUInt32BE(20),
      sha256: createHash("sha256").update(png).digest("hex"),
    },
  };
}

async function routeReadOnly(context) {
  await context.routeWebSocket("**/*", socket => socket.close());
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const kind = request.resourceType();
    const allowedDocument = kind !== "document" || (!url.search && documentPaths.has(url.pathname));
    if (
      request.method() !== "GET" ||
      url.origin !== index.origin ||
      kind === "media" ||
      !allowedDocument
    ) {
      return route.abort("blockedbyclient");
    }

    let response;
    try {
      response = await route.fetch({ maxRedirects: 0, timeout: 10000 });
    } catch {
      return route.abort("failed");
    }
    if (response.status() >= 300 && response.status() < 400 && response.headers().location) {
      return route.abort("blockedbyclient");
    }
    return route.fulfill({ response });
  });
}

async function focusPredecessor(page) {
  return page.locator(tagLinks).evaluateAll((anchors, target) => {
    const tabbable = anchors.filter(anchor => {
      return (
        anchor.tabIndex >= 0 &&
        anchor.getClientRects().length > 0 &&
        getComputedStyle(anchor).visibility === "visible" &&
        !anchor.closest("[inert]")
      );
    });
    const matches = tabbable.filter(anchor => anchor.href === target);
    if (matches.length !== 1) return { matches: matches.length, positioned: false };
    const previous = tabbable[tabbable.indexOf(matches[0]) - 1];
    previous?.focus();
    return {
      matches: matches.length,
      positioned: Boolean(previous && previous === document.activeElement),
    };
  }, detail.href);
}

async function waitForDetail(page) {
  await page.waitForURL(detail.href, { waitUntil: "domcontentloaded" });
  const heading = page.locator("main").getByRole("heading", { level: 1, name: /线性代数/ });
  await heading.waitFor();
}

async function observeTag(browser, colorScheme) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "zh-CN",
    colorScheme,
    reducedMotion: "reduce",
    serviceWorkers: "block",
    acceptDownloads: false,
  });
  const frames = [];
  let step = "open_index";
  try {
    await routeReadOnly(context);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(index.href, { waitUntil: "domcontentloaded", timeout: 15000 });
    if (!response?.ok() || page.url() !== index.href) {
      return { colorScheme, status: "index_unavailable", httpStatus: response?.status() ?? null };
    }
    frames.push(await capture(page, "index"));

    step = "tab_to_tag";
    const control = await focusPredecessor(page);
    if (!control.positioned) {
      return { colorScheme, status: "tag_predecessor_unavailable", control, frames };
    }
    await page.keyboard.press("Tab");
    const focused = await capture(page, "tag_focused");
    frames.push(focused);
    if (!focused.selectedTagFocused) return { colorScheme, status: "tag_not_focused", frames };

    step = "open_detail";
    await page.keyboard.press("Enter");
    await waitForDetail(page);
    frames.push(await capture(page, "detail"));

    step = "reload_detail";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await waitForDetail(page);
    if (!reloaded?.ok()) return { colorScheme, status: "reload_unverified", frames };
    frames.push(await capture(page, "detail_reloaded"));

    step = "return_to_index";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(index.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    frames.push(await capture(page, "returned"));
    return { colorScheme, status: "observed", frames };
  } catch (error) {
    return { colorScheme, status: "incomplete", step, error: error.name, frames };
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const browserVersion = browser.version();
const evidence = [];
try {
  for (const colorScheme of ["light", "dark"]) {
    evidence.push(await observeTag(browser, colorScheme));
  }
} finally {
  await browser.close();
}

const sourceHash = createHash("sha256")
  .update(await readFile(new URL(import.meta.url)))
  .digest("hex");
await writeFile(
  path.join(process.env.INTEGRATION_REPORT, "reference-tag-observation.json"),
  JSON.stringify(
    {
      source: index.href,
      tagRoute: detail.pathname,
      candidateCommit: process.env.FOLIO_REFERENCE_TAG_COMMIT,
      probeSha256: sourceHash,
      browser: "chromium",
      browserVersion,
      requestedViewport: viewport,
      captures: "ephemeral; only dimensions and hashes are exported",
      evidence,
    },
    null,
    2
  ) + "\n"
);
process.stdout.write("Reference tag observation: " + JSON.stringify(evidence) + "\n");

import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const reference = new URL(
  "https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-memory/"
);
const selectors = {
  menu: "[data-folio-mobile-menu-toggle]",
  drawer: "#starlight__sidebar",
  footer: "#starlight__sidebar [data-folio-sidebar-toggle]",
  content: ".main-frame",
};
const viewport = { width: 320, height: 844 };
const observations = [];
const blockedRequests = {};
let step = "launch";
let result = { status: "incomplete" };

const browser = await chromium.launch();
const browserVersion = browser.version();
try {
  step = "context";
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "zh-CN",
    colorScheme: "light",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  await context.route("**/*", async route => {
    const request = route.request();
    const target = new URL(request.url());
    const kind = request.resourceType();
    if (request.method() !== "GET" || target.origin !== reference.origin || kind === "media") {
      blockedRequests[kind] = (blockedRequests[kind] ?? 0) + 1;
      return route.abort("blockedbyclient");
    }

    let response;
    try {
      response = await route.fetch({ maxRedirects: 0, timeout: 10000 });
    } catch {
      blockedRequests.fetch = (blockedRequests.fetch ?? 0) + 1;
      return route.abort("failed");
    }
    if (response.status() >= 300 && response.status() < 400 && response.headers().location) {
      blockedRequests.redirect = (blockedRequests.redirect ?? 0) + 1;
      return route.abort("blockedbyclient");
    }
    return route.fulfill({ response });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  step = "load";
  const response = await page.goto(reference.href, { waitUntil: "domcontentloaded", timeout: 15000 });
  const isReference = () => {
    const active = new URL(page.url());
    return active.origin === reference.origin && active.pathname === reference.pathname;
  };
  const atReference = isReference();
  if (response?.ok() && atReference) {
    const controls = await page.evaluate(
      sel =>
        Object.fromEntries(
          Object.entries(sel).map(([key, selector]) => [
            key,
            document.querySelectorAll(selector).length,
          ])
        ),
      selectors
    );
    if (Object.values(controls).every(count => count === 1)) {
      const capture = async phase => {
        const geometry = await page.evaluate(sel => {
          const menu = document.querySelector(sel.menu);
          const drawer = document.querySelector(sel.drawer);
          const footer = document.querySelector(sel.footer);
          const content = document.querySelector(sel.content);
          const expanded = menu.getAttribute("aria-expanded");
          const theme = document.documentElement.getAttribute("data-theme");
          return {
            menuExpanded: expanded === "true" || expanded === "false" ? expanded : null,
            drawerDisplayed:
              drawer.getClientRects().length > 0 && getComputedStyle(drawer).visibility !== "hidden",
            footerHasFocus: document.activeElement === footer,
            footerVisibleFocus: footer.matches(":focus-visible"),
            menuHasFocus: document.activeElement === menu,
            menuVisibleFocus: menu.matches(":focus-visible"),
            contentInert: content.hasAttribute("inert"),
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            theme: ["gray", "dark", "green", "cream", "system", "light"].includes(theme)
              ? theme
              : null,
          };
        }, selectors);
        const bytes = await page.screenshot({ animations: "disabled", timeout: 8000 });
        observations.push({
          phase,
          geometry,
          frame: {
            width: bytes.readUInt32BE(16),
            height: bytes.readUInt32BE(20),
            sha256: createHash("sha256").update(bytes).digest("hex"),
            bytes: bytes.length,
          },
        });
      };
      const menu = page.locator(selectors.menu);
      const footer = page.locator(selectors.footer);
      step = "initial";
      await capture("initial");
      step = "open";
      await menu.focus();
      await page.keyboard.press("Enter");
      await footer.waitFor({ state: "visible" });
      await footer.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await capture("open");
      const open = observations.at(-1).geometry;
      if (open.footerHasFocus && open.drawerDisplayed && open.menuExpanded === "true") {
        step = "close";
        await page.keyboard.press("Enter");
        await footer.waitFor({ state: "hidden" });
        await capture("closed");
        result = {
          status: "observed",
          sameRoute: isReference(),
        };
      } else {
        result = { status: "open_state_unverified" };
      }
    } else {
      result = { status: "control_contract_not_observed", controls };
    }
  } else {
    result = { status: "reference_unavailable", httpStatus: response?.status() ?? null, atReference };
  }
} catch (error) {
  result = { status: "incomplete", step, error: error.name };
} finally {
  await browser.close();
}

await writeFile(
  path.join(process.env.RUNNER_TEMP, "article-catalog/reference-drawer-observation.json"),
  JSON.stringify(
    {
      source: "public-brushup",
      path: reference.pathname,
      candidateCommit: process.env.FOLIO_ARTICLE_CANDIDATE,
      engine: "chromium",
      browserVersion,
      requestedViewport: viewport,
      captures: "ephemeral; only dimensions and hashes are exported",
      startedBy: "manual commit trailer",
      blockedRequests,
      result,
      observations,
    },
    null,
    2
  ) + "\n"
);
console.log("Reference drawer observation: " + JSON.stringify({ result, observations }));

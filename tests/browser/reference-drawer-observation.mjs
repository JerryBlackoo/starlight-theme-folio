import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const reference = new URL(
  "https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-memory/"
);
const drawerSelector = "#starlight__sidebar";
const contentSelector = ".main-frame";
const menuOptions = [
  "[data-folio-mobile-menu-toggle]",
  "starlight-menu-button button",
  `button[aria-expanded][aria-controls="starlight__sidebar"]:not(#starlight__sidebar *)`,
  `button[popovertarget="starlight__sidebar"]:not(#starlight__sidebar *)`,
  `header button[aria-expanded]:is([aria-label="菜单"], [aria-label="Menu"])`,
  `header button[aria-expanded]:is([aria-label="打开导航"], [aria-label="打开菜单"])`,
  `header button[aria-expanded]:is([aria-label="Open navigation"], [aria-label="Open menu"])`,
];
const footerOptions = [
  "#starlight__sidebar [data-folio-sidebar-toggle]",
  `#starlight__sidebar button[aria-controls="starlight__sidebar"]`,
  `#starlight__sidebar button[aria-label="关闭导航"]`,
  `#starlight__sidebar button[aria-label="Close navigation"]`,
];

async function visibleControl(page, options) {
  for (const option of options) {
    const matches = page.locator(option);
    const visible = matches.filter({ visible: true });
    if ((await visible.count()) !== 1) continue;
    const index = await visible.evaluate((element, selector) => {
      return Array.from(document.querySelectorAll(selector)).indexOf(element);
    }, option);
    if (index >= 0) return { selector: option, index };
  }
  return null;
}

const viewport = { width: 320, height: 844 };
const observations = [];
const blockedRequests = {};
async function captureFrame(page) {
  const bytes = await page.screenshot({ animations: "disabled", timeout: 8000 });
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
  };
}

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
  const response = await page.goto(reference.href, {
    waitUntil: "domcontentloaded",
    timeout: 15000,
  });
  const isReference = () => {
    const active = new URL(page.url());
    return active.origin === reference.origin && active.pathname === reference.pathname;
  };
  const atReference = isReference();
  if (response?.ok() && atReference) {
    const menuControl = await visibleControl(page, menuOptions);
    const controls = {
      menu: menuControl !== null,
      drawer: await page.locator(drawerSelector).count(),
      content: await page.locator(contentSelector).count(),
    };
    if (controls.menu && controls.drawer === 1 && controls.content === 1) {
      const selectors = {
        menu: menuControl,
        drawer: drawerSelector,
        content: contentSelector,
        footer: null,
      };
      const capture = async phase => {
        const geometry = await page.evaluate(sel => {
          const menu = document.querySelectorAll(sel.menu.selector)[sel.menu.index];
          const drawer = document.querySelector(sel.drawer);
          const footer = sel.footer
            ? document.querySelectorAll(sel.footer.selector)[sel.footer.index]
            : null;
          const content = document.querySelector(sel.content);
          const bounds = drawer.getBoundingClientRect();
          const expanded = menu.getAttribute("aria-expanded");
          const theme = document.documentElement.getAttribute("data-theme");
          return {
            menuExpanded: expanded === "true" || expanded === "false" ? expanded : null,
            drawerDisplayed:
              bounds.width > 0 &&
              bounds.right > 0 &&
              bounds.left < window.innerWidth &&
              getComputedStyle(drawer).visibility !== "hidden",
            footerHasFocus: document.activeElement === footer,
            footerVisibleFocus: footer?.matches(":focus-visible") ?? false,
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
        observations.push({ phase, geometry, frame: await captureFrame(page) });
      };
      const menu = page.locator(selectors.menu.selector).nth(selectors.menu.index);
      step = "initial";
      await capture("initial");
      step = "open";
      await menu.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(selection => {
        const button = document.querySelectorAll(selection.selector)[selection.index];
        return button?.getAttribute("aria-expanded") === "true";
      }, selectors.menu);
      selectors.footer = await visibleControl(page, footerOptions);
      if (selectors.footer) {
        await page.locator(selectors.footer.selector).nth(selectors.footer.index).focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
      }
      await capture("open");
      const open = observations.at(-1).geometry;
      const footerObservable = Boolean(selectors.footer && open.footerHasFocus);
      if (open.drawerDisplayed && open.menuExpanded === "true") {
        step = "close";
        if (!footerObservable) await menu.focus();
        await page.keyboard.press("Enter");
        await page.waitForFunction(selection => {
          const button = document.querySelectorAll(selection.selector)[selection.index];
          return button?.getAttribute("aria-expanded") === "false";
        }, selectors.menu);
        await capture("closed");
        result = {
          status: footerObservable ? "observed" : "menu_only_observed",
          sameRoute: isReference(),
          footerDiscovered: Boolean(selectors.footer),
        };
      } else {
        result = { status: "open_state_unverified" };
      }
    } else {
      step = "initial_control_diagnostics";
      const geometry = await page.evaluate(options => {
        const viewport = document.querySelector('meta[name="viewport"]');
        return {
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          clientWidth: document.documentElement.clientWidth,
          declaresDeviceWidth:
            viewport?.getAttribute("content")?.includes("width=device-width") ?? false,
          candidateCounts: options.map(selector => document.querySelectorAll(selector).length),
        };
      }, menuOptions);
      observations.push({ phase: "initial", geometry, frame: await captureFrame(page) });
      result = { status: "control_contract_not_observed", controls };
    }
  } else {
    result = {
      status: "reference_unavailable",
      httpStatus: response?.status() ?? null,
      atReference,
    };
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
const evidence = JSON.stringify({ result, observations });
process.stdout.write(`Reference drawer observation: ${evidence}\n`);

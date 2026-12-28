import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const reference = new URL(
  "https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-memory/"
);
const home = new URL("/", reference);
const requestedScenario = process.argv[2];
const referenceScenarios = [
  "drawer-link",
  "drawer-touch",
  "drawer-touch-dark",
  "drawer-touch-history",
  "header-title",
  "header-home",
  "header-home-history",
  "header-focus",
  "header-focus-reverse",
  "header-focus-desktop",
  "header-focus-paint",
];
const scenario = referenceScenarios.includes(requestedScenario)
  ? requestedScenario
  : "drawer-footer";
const linkScenario = scenario === "drawer-link";
const headerScenario = scenario === "header-title";
const homeHistory = scenario === "header-home-history";
const homeScenario = scenario === "header-home" || homeHistory;
const focusPaintScenario = scenario === "header-focus-paint";
const desktopFocusScenario = scenario === "header-focus-desktop" || focusPaintScenario;
const reverseFocusScenario = scenario === "header-focus-reverse" || desktopFocusScenario;
const focusScenario = scenario === "header-focus" || reverseFocusScenario;
const darkTouchScenario = scenario === "drawer-touch-dark";
const historyTouchScenario = scenario === "drawer-touch-history";
const touchScenario = scenario === "drawer-touch" || darkTouchScenario || historyTouchScenario;
const destination = new URL(
  "/posts/graduate-entrance/english/vocabulary/english-vocabulary-error-log/",
  reference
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

async function selectDarkFromReaderSettings(page, { touch = true } = {}) {
  const activate = control => (touch ? control.tap() : control.click());
  const name = /^外观与阅读设置(?:（当前主题：(灰色|绿色|米色|深色)）)?$/;
  const trigger = page.getByRole("button", { name }).filter({ visible: true });
  if ((await trigger.count()) !== 1) return "palette_not_observed";
  await activate(trigger);

  const options = { name: "深色", exact: true };
  const candidates = [
    page.getByRole("radio", options),
    page.getByRole("button", options),
    page.getByRole("option", options),
    page.getByText("深色", { exact: true }),
  ];
  for (const candidate of candidates) {
    const visible = candidate.filter({ visible: true });
    if ((await visible.count()) !== 1) continue;
    await activate(visible);
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await page.keyboard.press("Escape");
    return "dark_selected";
  }
  return "dark_choice_not_observed";
}

async function drawerDestinationLink(page) {
  const href = `:is([href="${destination.pathname}"], [href="${destination.href}"])`;
  const link = page.locator(`${drawerSelector} a${href}:not([download])`).filter({ visible: true });
  if ((await link.count()) !== 1) return null;
  const matches = await link.evaluate(
    (anchor, expected) => anchor.href === expected,
    destination.href
  );
  return matches ? link : null;
}

async function observeDrawerNewTab(page, capture, isReference, documentStatuses) {
  await capture("new-tab-ready");
  const link = await drawerDestinationLink(page);
  if (!link) return { status: "public_link_not_observed" };

  const sourceUrl = page.url();
  let popup;
  let destinationStatus = null;
  let destinationFrame = null;
  let errorName = null;
  try {
    await Promise.all([
      page
        .context()
        .waitForEvent("page", { timeout: 8000 })
        .then(tab => {
          popup = tab;
        }),
      link.click({ modifiers: ["ControlOrMeta"] }),
    ]);
    await popup.waitForURL(destination.href, { waitUntil: "domcontentloaded", timeout: 8000 });
    destinationStatus = documentStatuses.get(destination.pathname) ?? null;
    if (destinationStatus >= 200 && destinationStatus < 300) {
      const heading = popup.locator("main h1, .main-frame h1").filter({ visible: true }).first();
      await heading.waitFor({ state: "visible" });
      destinationFrame = await captureFrame(popup);
    }
  } catch (error) {
    errorName = error.name;
  } finally {
    if (popup) await popup.close();
  }
  await page.bringToFront();
  const sourceRetained = () => isReference() && page.url() === sourceUrl;
  if (sourceRetained()) {
    await capture("new-tab-returned");
    await page.keyboard.press("Escape");
    if (sourceRetained()) await capture("new-tab-escape");
  }
  return {
    status: destinationFrame ? "observed" : "destination_unverified",
    destination: destination.pathname,
    destinationStatus,
    sameSourceRoute: sourceRetained(),
    popupOpened: Boolean(popup),
    destinationFrame,
    errorName,
  };
}

async function observeDrawerTouch(page, menu, selection, capture, destinationResponses) {
  await capture("touch-initial");
  for (const [phase, expected] of [
    ["touch-open", "true"],
    ["touch-closed", "false"],
    ["touch-reopened", "true"],
  ]) {
    await menu.tap();
    await page.waitForFunction(
      ({ selection, expected }) => {
        const button = document.querySelectorAll(selection.selector)[selection.index];
        return button?.getAttribute("aria-expanded") === expected;
      },
      { selection, expected }
    );
    await capture(phase);
  }

  const link = await drawerDestinationLink(page);
  if (!link) return { status: "public_link_not_observed" };
  const pageCount = page.context().pages().length;
  await Promise.all([
    page.waitForURL(destination.href, { waitUntil: "domcontentloaded" }),
    link.tap(),
  ]);
  const sameTab = page.context().pages().length === pageCount && page.url() === destination.href;
  if (!sameTab) return { status: "destination_unverified", sameTab, destinationResponses };
  const heading = page
    .getByRole("heading", { level: 1, name: "英语易错易混词记录", exact: true })
    .filter({ visible: true });
  await heading.waitFor({ state: "visible" });
  await capture("touch-arrived");

  if (historyTouchScenario) {
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(reference.href, { waitUntil: "domcontentloaded" });
    await page
      .getByRole("heading", { level: 1, name: "考研英语词汇记忆方法", exact: true })
      .waitFor({ state: "visible" });
    await capture("touch-history-back");

    await page.goForward({ waitUntil: "domcontentloaded" });
    await page.waitForURL(destination.href, { waitUntil: "domcontentloaded" });
    await heading.waitFor({ state: "visible" });
    await capture("touch-history-forward");
  }

  let canonicalGetStatus = null;
  let canonicalGetError = null;
  if (!destinationResponses.some(({ status }) => status >= 200 && status < 300)) {
    try {
      const response = await page.request.get(destination.href, { maxRedirects: 0, timeout: 8000 });
      canonicalGetStatus = response.status();
      await response.dispose();
    } catch (error) {
      canonicalGetError = error.name;
    }
  }
  return {
    status: "observed",
    sameTab,
    destination: destination.pathname,
    headingObserved: true,
    historyObserved: historyTouchScenario || undefined,
    destinationResponses,
    canonicalGetStatus,
    canonicalGetError,
  };
}

const viewport = desktopFocusScenario ? { width: 1440, height: 900 } : { width: 320, height: 844 };
const observations = [];
const blockedRequests = {};
const documentStatuses = new Map();
const destinationResponses = [];
async function captureFrame(page, clip) {
  const bytes = await page.screenshot({ animations: "disabled", timeout: 8000, clip });
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
  };
}

async function observeCompactTitle(page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const title = page.locator("a.site-title").filter({ visible: true });
  const matches = await title.count();
  if (matches !== 1) return { status: "title_link_unverified", matches };
  return title.evaluate(link => {
    const label = link.querySelector("span:not(.sr-only)");
    const wrapper = link.closest(".title-wrapper");
    const header = link.closest("header, [data-folio-header-root]");
    if (!label || !wrapper || !header || !label.textContent?.trim()) {
      return { status: "title_label_unverified" };
    }
    const labelBox = label.getBoundingClientRect();
    const wrapperBox = wrapper.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(label);
    const lines = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
    const clipped = lines.some(
      line =>
        line.left < Math.max(labelBox.left, wrapperBox.left, 0) - 1 ||
        line.right > Math.min(labelBox.right, wrapperBox.right, innerWidth) + 1 ||
        line.top < Math.max(labelBox.top, wrapperBox.top, 0) - 1 ||
        line.bottom > Math.min(labelBox.bottom, wrapperBox.bottom, innerHeight) + 1
    );
    const controls = [...header.querySelectorAll("button")].filter(button =>
      button.checkVisibility({ visibilityProperty: true })
    );
    const overlappingControls = controls.filter(button => {
      const box = button.getBoundingClientRect();
      return lines.some(
        line =>
          Math.min(line.right, box.right) > Math.max(line.left, box.left) + 1 &&
          Math.min(line.bottom, box.bottom) > Math.max(line.top, box.top) + 1
      );
    }).length;
    const home = new URL(link.href);
    const homeLink =
      home.origin === location.origin && home.pathname === "/" && !home.search && !home.hash;
    const theme = document.documentElement.dataset.theme;
    return {
      status: lines.length === 0 ? "unpainted" : clipped ? "clipped" : "fits",
      homeLink,
      titleCharacters: Array.from(label.textContent.trim()).length,
      textRows: new Set(lines.map(line => Math.round(line.top))).size,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      buttonCount: controls.length,
      overlappingControls,
      theme: ["gray", "dark", "light", "system"].includes(theme) ? theme : null,
    };
  });
}

async function observeHeaderTitle(page, observations) {
  const captureTitle = async (phase, width) => {
    await page.setViewportSize({ width, height: 844 });
    const geometry = await observeCompactTitle(page);
    observations.push({ phase, geometry, frame: await captureFrame(page) });
  };
  await captureTitle("title-gray-320", 320);
  await captureTitle("title-gray-390", 390);
  const palette = await selectDarkFromReaderSettings(page);
  if (palette !== "dark_selected") return { status: "dark_palette_unverified", palette };
  await captureTitle("title-dark-390", 390);
  await captureTitle("title-dark-320", 320);
  const measured = observations.every(({ geometry }) =>
    ["fits", "clipped"].includes(geometry.status)
  );
  return { status: measured ? "observed" : "title_unverified", palette };
}

async function observeHeaderHome(page, observations, palettes = ["gray", "dark"]) {
  const html = page.locator("html");
  const title = page.locator("a.site-title").filter({ visible: true });
  const matchesHome = () =>
    title.evaluate(
      (link, expected) => link.href === expected && !link.hasAttribute("download"),
      home.href
    );
  const reachTitle = async () => {
    for (let tabs = 0; tabs <= 8; tabs += 1) {
      const focused = await title.evaluate(
        link => link === document.activeElement && link.matches(":focus-visible")
      );
      if (focused) return tabs;
      if (tabs < 8) await page.keyboard.press("Tab");
    }
    return null;
  };
  const capture = async (phase, width, palette, keyboard) => {
    const theme = await html.getAttribute("data-theme");
    observations.push({
      phase,
      width,
      palette,
      theme: ["gray", "dark", "light", "system"].includes(theme) ? theme : null,
      route: new URL(page.url()).pathname,
      ...(keyboard ? { keyboard } : {}),
      frame: await captureFrame(page),
    });
  };

  for (const palette of palettes) {
    if (palette === "dark") {
      if (homeHistory) step = "dark-select";
      const selected = await selectDarkFromReaderSettings(page);
      if (selected !== "dark_selected") return { status: "dark_palette_unverified", selected };
    }
    for (const width of [320, 390]) {
      const mark = phase => {
        if (homeHistory) step = palette + "-" + width + "-" + phase;
      };
      mark("set-viewport");
      await page.setViewportSize({ width, height: 844 });
      if ((await title.count()) !== 1 || !(await matchesHome())) {
        return { status: "home_title_unverified", width, palette };
      }
      let tabs;
      if (homeHistory) {
        mark("reload-reading");
        const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
        if (!reloaded?.ok() || page.url() !== reference.href) {
          return { status: "reading_reload_unverified", width, palette };
        }
        await title.waitFor();
        mark("focus-title-with-tab");
        tabs = await reachTitle();
        if (tabs === null || tabs === 0) {
          return { status: "home_title_tab_unverified", width, palette, tabs };
        }
      } else {
        await title.focus();
        if (!(await title.evaluate(link => link === document.activeElement))) {
          return { status: "home_title_focus_unverified", width, palette };
        }
      }
      await capture("reading-focused", width, palette, homeHistory ? { tabs } : undefined);
      mark("open-home");
      await page.keyboard.press("Enter");
      await page.waitForURL(home.href, { waitUntil: "domcontentloaded" });
      mark("wait-for-home-content");
      await page.locator("main").waitFor();
      await capture("home-open", width, palette);

      mark("return-to-reading");
      await page.goBack({ waitUntil: "domcontentloaded" });
      await page.waitForURL(reference.href, { waitUntil: "domcontentloaded" });
      await title.waitFor();
      if ((await title.count()) !== 1 || !(await matchesHome())) {
        return { status: "restored_title_unverified", width, palette };
      }
      if (homeHistory) {
        const returnedFocus = await title.evaluate(link => {
          if (link === document.activeElement) return "title";
          return document.activeElement === document.body ? "body" : "other";
        });
        await capture("reading-back", width, palette, { returnedFocus });
        mark("refocus-title-after-back");
        const returnTabs = await reachTitle();
        if (returnTabs === null) {
          return { status: "restored_title_tab_unverified", width, palette, returnedFocus };
        }
        await capture("reading-refocused", width, palette, { tabs: returnTabs });
      } else {
        await capture("reading-back", width, palette);
      }
    }
  }

  const paletteRetained = observations.every(frame => frame.theme === frame.palette);
  return { status: paletteRetained ? "observed" : "palette_not_preserved" };
}

async function captureTitlePaint(page, title) {
  const clip = await title.evaluate(link => {
    const bounds = link.getBoundingClientRect();
    const x = Math.floor(bounds.left) - 4;
    const y = Math.floor(bounds.top) - 4;
    const right = Math.ceil(bounds.right) + 4;
    const bottom = Math.ceil(bounds.bottom) + 4;
    const onScreen = x >= 0 && y >= 0 && right <= innerWidth && bottom <= innerHeight;
    if (!onScreen || scrollX !== 0 || scrollY !== 0) return null;
    return { x, y, width: right - x, height: bottom - y };
  });
  if (!clip) return null;

  const frame = await captureFrame(page, clip);
  if (frame.width !== clip.width || frame.height !== clip.height) return null;
  return { clip, frame };
}

async function observeHeaderFocus(page, observations, palettes = ["gray", "dark"]) {
  const title = page.locator("a.site-title").filter({ visible: true });
  const phase = async (state, width, palette, tabs) => {
    const style = await title.evaluate(link => {
      const css = getComputedStyle(link);
      return {
        active: document.activeElement === link,
        focusVisible: link.matches(":focus-visible"),
        theme: document.documentElement.dataset.theme,
        outlineStyle: css.outlineStyle,
        outlineWidth: css.outlineWidth,
        outlineOffset: css.outlineOffset,
        boxShadow: css.boxShadow,
      };
    });
    const row = { state, width, palette, tabs, style, frame: await captureFrame(page) };
    if (focusPaintScenario) row.titlePaint = await captureTitlePaint(page, title);
    observations.push(row);
  };

  const viewports = desktopFocusScenario ? [viewport] : [viewport, { width: 390, height: 844 }];
  for (const palette of palettes) {
    if (palette === "dark") {
      step = "select-dark-reader-settings";
      const selected = await selectDarkFromReaderSettings(page, { touch: !desktopFocusScenario });
      if (selected !== "dark_selected") return { status: "dark_palette_unverified", selected };
    }
    for (const screen of viewports) {
      const { width } = screen;
      step = palette + "-" + width + "-load-reading-for-focus";
      await page.setViewportSize(screen);
      const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
      if (!reloaded?.ok() || page.url() !== reference.href || (await title.count()) !== 1) {
        return { status: "title_link_unverified", width, palette };
      }
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await phase("before", width, palette, 0);
      let tabs = 0;
      do {
        await page.keyboard.press("Tab");
        tabs++;
      } while (tabs < 8 && !(await title.evaluate(link => document.activeElement === link)));
      if (!(await title.evaluate(link => document.activeElement === link))) {
        return { status: "tab_target_unverified", width, palette };
      }
      await phase("focused", width, palette, tabs);
      if (reverseFocusScenario) {
        step = palette + "-" + width + "-tab-past-title";
        await page.keyboard.press("Tab");
        const leftTitle = await title.evaluate(link => {
          const active = document.activeElement;
          return active !== link && active !== document.body && active?.matches(":focus-visible");
        });
        await phase("tabbed-past", width, palette, tabs + 1);
        if (!leftTitle) return { status: "next_tab_target_unverified", width, palette };

        step = palette + "-" + width + "-shift-tab-to-title";
        await page.keyboard.press("Shift+Tab");
        await phase("reverse-focused", width, palette, tabs);
      }
    }
  }
  const verified = observations.every(row => {
    const focused = ["focused", "reverse-focused"].includes(row.state);
    return (
      row.style.theme === row.palette &&
      row.style.active === focused &&
      row.style.focusVisible === focused
    );
  });
  if (!verified) return { status: "focus_state_unverified" };
  if (focusPaintScenario) {
    for (const palette of palettes) {
      const phaseNames = ["before", "focused", "tabbed-past", "reverse-focused"];
      const crops = phaseNames.map(state => {
        const row = observations.find(item => item.palette === palette && item.state === state);
        return row?.titlePaint;
      });
      const expectedClip = JSON.stringify(crops[0]?.clip);
      if (crops.some(crop => !crop || JSON.stringify(crop.clip) !== expectedClip)) {
        return { status: "focus_paint_geometry_unverified", palette };
      }

      const [before, focused, past, returned] = crops.map(crop => crop.frame.sha256);
      if (before === focused || before !== past || focused !== returned) {
        return { status: "focus_paint_transition_unverified", palette };
      }
    }
  }
  return { status: "observed" };
}

async function observeSeparatePalettes(context, page, observe) {
  const gray = await observe(page, observations, ["gray"]);
  if (gray.status !== "observed") return gray;

  step = "dark-open-fresh-reading-page";
  const darkPage = await context.newPage();
  darkPage.setDefaultTimeout(8000);
  const loaded = await darkPage.goto(reference.href, {
    waitUntil: "domcontentloaded",
    timeout: 15000,
  });
  if (!loaded?.ok() || darkPage.url() !== reference.href) {
    return { status: "dark_reading_unverified", httpStatus: loaded?.status() ?? null };
  }
  return observe(darkPage, observations, ["dark"]);
}

let step = "launch";
let result = { status: "incomplete" };
let paletteSelection = null;

const browser = await chromium.launch();
const browserVersion = browser.version();
try {
  step = "context";
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: !desktopFocusScenario,
    hasTouch: !desktopFocusScenario,
    locale: "zh-CN",
    colorScheme: "light",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    acceptDownloads: false,
  });
  await context.routeWebSocket("**/*", socket => socket.close());
  await context.route("**/*", async route => {
    const request = route.request();
    const target = new URL(request.url());
    const kind = request.resourceType();
    const publicDocument =
      kind !== "document" ||
      (!target.search &&
        (target.pathname === reference.pathname ||
          ((linkScenario || touchScenario) && target.pathname === destination.pathname) ||
          (homeScenario && target.pathname === home.pathname)));
    if (
      request.method() !== "GET" ||
      target.origin !== reference.origin ||
      kind === "media" ||
      !publicDocument
    ) {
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
    if (kind === "document") documentStatuses.set(target.pathname, response.status());
    if (touchScenario && target.href === destination.href && destinationResponses.length < 8) {
      destinationResponses.push({ resourceType: kind, status: response.status() });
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
  if (response?.ok() && atReference && headerScenario) {
    step = "read-compact-title";
    result = await observeHeaderTitle(page, observations);
    paletteSelection = result.palette ?? null;
  } else if (response?.ok() && atReference && homeScenario) {
    step = "activate-reading-title-home";
    result = homeHistory
      ? await observeSeparatePalettes(context, page, observeHeaderHome)
      : await observeHeaderHome(page, observations);
  } else if (response?.ok() && atReference && focusScenario) {
    step = "focus-title-with-tab";
    result = reverseFocusScenario
      ? await observeSeparatePalettes(context, page, observeHeaderFocus)
      : await observeHeaderFocus(page, observations);
  } else if (response?.ok() && atReference) {
    if (darkTouchScenario) {
      step = "dark-palette";
      paletteSelection = await selectDarkFromReaderSettings(page);
    }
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
      if (darkTouchScenario && paletteSelection !== "dark_selected") {
        await capture("touch-theme-unverified");
        result = { status: "dark_theme_unverified" };
      } else if (touchScenario) {
        step = "touch";
        result = await observeDrawerTouch(
          page,
          menu,
          selectors.menu,
          capture,
          destinationResponses
        );
        if (darkTouchScenario && result.status === "observed") {
          const themeRetained = observations.every(frame => frame.geometry.theme === "dark");
          result = { ...result, themeRetained };
        }
      } else {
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
          if (linkScenario && result.sameRoute) {
            step = "new-tab";
            await menu.focus();
            await page.keyboard.press("Enter");
            try {
              await page.waitForFunction(selection => {
                const button = document.querySelectorAll(selection.selector)[selection.index];
                return button?.getAttribute("aria-expanded") === "true";
              }, selectors.menu);
              result.newTab = await observeDrawerNewTab(
                page,
                capture,
                isReference,
                documentStatuses
              );
            } catch (error) {
              result.newTab = { status: "incomplete", error: error.name };
            }
          }
        } else {
          result = { status: "open_state_unverified" };
        }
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

const probeSha256 = createHash("sha256")
  .update(await readFile(new URL(import.meta.url)))
  .digest("hex");
await writeFile(
  path.join(process.env.RUNNER_TEMP, "article-catalog/reference-drawer-observation.json"),
  JSON.stringify(
    {
      source: "public-brushup",
      path: reference.pathname,
      candidateCommit: process.env.FOLIO_ARTICLE_CANDIDATE,
      probeSha256,
      engine: "chromium",
      browserVersion,
      requestedViewport: viewport,
      scenario,
      paletteSelection,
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
const evidence = JSON.stringify({
  scenario,
  paletteSelection,
  probeSha256,
  result,
  observations,
});
process.stdout.write(`Reference drawer observation: ${evidence}\n`);

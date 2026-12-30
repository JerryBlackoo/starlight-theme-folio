import { writeFile } from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import { measureSearchRetryLayout } from "../browser/search-retry-layout.mjs";
import {
  test,
  expect,
  choosePalette,
  palette,
  capture,
} from "../../../harness/tests/e2e/helpers.ts";

const modes = ["available", "categories-only", "empty", "inactive", "unconfigured"];
const mode = process.env.FOLIO_HOME_MODE;
if (!mode || !modes.includes(mode)) {
  throw new Error("A known original homepage fixture mode is required");
}
const state =
  mode === "inactive"
    ? "no-active-archive"
    : mode === "unconfigured"
      ? "not-configured"
      : mode === "categories-only"
        ? "available"
        : mode;
const values =
  mode === "available"
    ? ["6", "5", "3", "1"]
    : mode === "empty"
      ? ["0", "0", "0", "0"]
      : mode === "categories-only"
        ? ["0", "2", "0", "0"]
        : ["—", "—", "—", "—"];

async function tabTo(page: Page, target: Locator) {
  for (let tabs = 1; tabs <= 96; tabs++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate(link => link === document.activeElement)) return tabs;
  }
  throw new Error("Keyboard focus did not reach the expected element");
}

test("F011 opens the recent updates section directly from the Home hero by keyboard", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available" && mode !== "unconfigured", "Original archive and absent archive");
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));

  const actions = page.locator(".folio-home-hero-actions");
  const jump = actions.getByRole("link", { name: "Recent updates", exact: true });
  const updates = page.getByRole("region", { name: "Recent updates", exact: true });
  const heading = updates.getByRole("heading", { level: 2, name: "Recent updates", exact: true });
  const file = (phase: string) =>
    testInfo.outputPath(`F011-jump-${testInfo.project.name}-${phase}.png`);
  const captureArea = async (area: Locator, phase: string) => {
    const box = await area.boundingBox();
    const viewport = page.viewportSize();
    if (!box || !viewport) throw new Error("The Home action group and viewport must be available");
    const padding = 8;
    const x = Math.floor(box.x - padding);
    const y = Math.floor(box.y - padding);
    const right = Math.ceil(box.x + box.width + padding);
    const bottom = Math.ceil(box.y + box.height + padding);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(viewport.width);
    expect(bottom).toBeLessThanOrEqual(viewport.height);
    await page.screenshot({
      path: file(phase),
      clip: { x, y, width: right - x, height: bottom - y },
      animations: "disabled",
    });
  };

  await actions.scrollIntoViewIfNeeded();
  await captureArea(actions, "before");
  expect(await jump.count(), "Home hero must expose a direct Recent updates link").toBe(1);
  await expect(jump).toHaveAttribute("href", "#folio-home-updates-heading");
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    const rows = await actions.getByRole("link").evaluateAll(links => {
      return [...new Set(links.map(link => Math.round(link.getBoundingClientRect().top)))];
    });
    expect(rows).toHaveLength(1);
  }
  const tabs = await tabTo(page, jump);
  await expect(jump).toBeFocused();
  const focus = await jump.evaluate(link => {
    const style = getComputedStyle(link);
    return {
      visible: link.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(focus.visible).toBe(true);
  expect(focus.outlineStyle).not.toBe("none");
  expect(focus.outlineWidth).toBeGreaterThan(0);
  await captureArea(actions, "focused");
  await page.keyboard.press("Tab");
  await expect(jump).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(jump).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#folio-home-updates-heading$/);
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(updates.getByText("Dates unavailable", { exact: true })).toBeVisible();
  await expect(updates.locator("time")).toHaveCount(0);
  await captureArea(updates, "destination");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.hash);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
  const returnFocus = await jump.evaluate(link => {
    if (link === document.activeElement) return "link";
    return document.activeElement === document.body ? "body" : "other";
  });
  await actions.scrollIntoViewIfNeeded();
  await captureArea(actions, "returned");
  await writeFile(
    testInfo.outputPath(`F011-jump-${testInfo.project.name}-keyboard.json`),
    JSON.stringify({ tabs, focus, returnFocus, theme: palette(testInfo), mode }) + "\n"
  );
});

test("F030 keyboard search shortcut focuses the input and keeps the current query", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Representative original homepage fixture");
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  const file = (phase: string) =>
    testInfo.outputPath("F030-search-shortcut-" + testInfo.project.name + "-" + phase + ".png");
  const snapshot = async (target: Locator, phase: string) => {
    const box = await target.boundingBox();
    const viewport = page.viewportSize();
    if (!box || !viewport) throw new Error("Search control must be inside a known viewport");
    const margin = 6;
    const x = Math.max(0, Math.floor(box.x - margin));
    const y = Math.max(0, Math.floor(box.y - margin));
    const right = Math.min(viewport.width, Math.ceil(box.x + box.width + margin));
    const bottom = Math.min(viewport.height, Math.ceil(box.y + box.height + margin));
    expect(right).toBeGreaterThan(x);
    expect(bottom).toBeGreaterThan(y);
    await page.screenshot({
      path: file(phase),
      clip: { x, y, width: right - x, height: bottom - y },
      animations: "disabled",
    });
  };

  const openSearch = page.locator("site-search a.folio-search-link");
  await expect(openSearch).toBeVisible();
  await snapshot(openSearch, "before");
  await page.locator("main").evaluate(main => {
    const caption = document.createElement("h2");
    caption.id = "folio-search-input";
    caption.textContent = "Synthetic archive heading";
    main.append(caption);
  });
  await page.keyboard.press("Control+k");
  await expect(page).toHaveURL(url => /^\/search\/?$/.test(url.pathname));
  const input = page.locator("#folio-search-input");
  await expect(input).toBeVisible();
  try {
    await expect(input, "Control+K must focus the search input after navigation").toBeFocused();
  } finally {
    await snapshot(input, "arrived");
  }

  await page.keyboard.insertText("Original");
  await expect(input).toHaveValue("Original");
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "Original");
  const searchUrl = page.url();
  await page.keyboard.press("Tab");
  await expect(input).not.toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Original");
  await expect(page).toHaveURL(searchUrl);
  const outlineWidth = await input.evaluate(el =>
    Number.parseFloat(getComputedStyle(el).outlineWidth)
  );
  expect(outlineWidth).toBeGreaterThan(0);
  await snapshot(input, "refocused");

  await page.keyboard.press("Escape");
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  await snapshot(input, "cleared");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.hash);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
});

test("F030 opens a result from the generated index and returns to its query", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Use the original application fixtures in its built index");
  const requests = new Set<string>();
  page.on("response", response => {
    const url = new URL(response.url());
    if (
      response.ok() &&
      response.request().method() === "GET" &&
      url.origin === new URL(page.url()).origin &&
      url.pathname.includes("/pagefind/")
    ) {
      requests.add(url.pathname);
    }
  });

  const snapshot = (target: Locator, phase: string) =>
    target.screenshot({
      path: testInfo.outputPath(`F030-search-generated-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });
  await page.goto("/");
  await choosePalette(page, palette(testInfo));

  const query = "Reading sample";
  const input = page.locator("#folio-search-input");
  const result = page
    .locator("#folio-search-results .folio-search-result-link")
    .filter({ hasText: "Reading sample" });
  await page.goto(`/search/?q=${encodeURIComponent(query)}`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(input).toHaveValue(query);
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute("href", /\/fixtures\/reading\/?$/);
  expect([...requests].some(path => path.endsWith("/pagefind.js"))).toBe(true);
  expect([...requests].some(path => /\.pf_(meta|index|fragment)$/.test(path))).toBe(true);

  await tabTo(page, result);
  await expect(result).toBeFocused();
  await snapshot(result, "focused");
  await result.press("Enter");
  await expect(page).toHaveURL(/\/fixtures\/reading\/?$/);
  const heading = page.getByRole("heading", { level: 1, name: "Reading sample", exact: true });
  await expect(heading).toBeVisible();
  await snapshot(heading, "opened");

  await page.goBack();
  await expect(page).toHaveURL(
    url => url.pathname === "/search/" && url.searchParams.get("q") === query
  );
  await expect(input).toHaveValue(query);
  await expect(result).toBeVisible();
  await snapshot(result, "returned");
});

test("F030 records Pagefind section links beneath a result", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original generated index with a real section link");
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/?q=Reading%20sample");
  const result = page
    .locator("#folio-search-results .folio-search-result-link")
    .filter({ hasText: "Reading sample" });
  const card = result.locator("..");
  const sublinks = card.locator(".folio-search-subresult-link");
  const duplicate = sublinks.filter({
    has: page.locator(".folio-search-subresult-title", { hasText: /^Reading sample$/ }),
  });
  const section = sublinks.filter({
    has: page.locator(".folio-search-subresult-title", { hasText: /^Small table$/ }),
  });
  const captureLinks = (phase: string) => {
    const file = "F030-search-section-links-" + testInfo.project.name + "-" + phase + ".png";
    return page.screenshot({ path: testInfo.outputPath(file), animations: "disabled" });
  };

  await expect(result).toHaveAttribute("href", "/fixtures/reading/");
  await expect(duplicate).toHaveCount(0);
  await expect(sublinks).toHaveCount(1);
  await expect(section).toHaveAttribute("href", "/fixtures/reading/#small-table");
  await tabTo(page, result);
  await expect(result).toBeFocused();
  await captureLinks("results");

  await page.keyboard.press("Tab");
  await expect(section).toBeFocused();
  await captureLinks("section-focus");

  const links = await sublinks.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
  await page.evaluate(() => {
    document.addEventListener(
      "astro:page-load",
      () => {
        document.documentElement.dataset.folioSectionFixtureArrival = "opened";
      },
      { once: true }
    );
  });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(
    url => url.pathname === "/fixtures/reading/" && url.hash === "#small-table"
  );
  const arrival = page.locator("html");
  await expect(arrival).toHaveAttribute("data-folio-section-fixture-arrival", "opened");
  await expect(page.getByRole("heading", { name: "Small table", exact: true })).toBeInViewport();
  await captureLinks("section-opened");
  const receipt = { profile: testInfo.project.name, links };
  process.stdout.write("F030_SECTION_LINKS " + JSON.stringify(receipt) + "\n");
});

test("F030 searches and restores a Chinese generated index", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Use the original Chinese content from the actual build");
  const query = "岩盐校准";
  const missing = "鹭鸶箜篌";
  const base = "/zh-cn/_folio-test/search-chinese/";
  const input = page.locator("#folio-search-input");
  const root = page.locator("#folio-search-root");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const empty = page.locator("#folio-search-empty");
  const queryMatches = (value: string) =>
    expect(page).toHaveURL(
      url => url.pathname === "/zh-cn/search/" && url.searchParams.get("q") === value
    );
  const assertResults = async () => {
    await expect(results).toHaveCount(2);
    const paths = await results.evaluateAll(links =>
      links.map(link => new URL((link as HTMLAnchorElement).href).pathname)
    );
    expect([...paths].sort()).toEqual([base + "salt-a/", base + "salt-b/"]);
  };
  const capture = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(
        "F030-search-generated-chinese-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/zh-cn/search/");
  await expect(root).toHaveAttribute("data-lang", "zh-CN");
  await input.fill(query);
  await input.press("Enter");
  await queryMatches(query);
  await assertResults();
  await capture("query");

  const target = results.filter({ hasText: "岩盐校准记录甲" });
  await input.focus();
  const tabs = await tabTo(page, target);
  const openedFromScroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === base + "salt-a/");
  await expect(page.getByRole("heading", { name: "岩盐校准记录甲" })).toBeVisible();
  await capture("opened");
  await page.goBack();
  await queryMatches(query);
  await expect(input).toHaveValue(query);
  await assertResults();
  const restored = await input.evaluate(search => {
    const focused = document.activeElement;
    let focus = "other";
    if (focused === search) focus = "input";
    else if (focused === document.body) focus = "body";
    else if (focused?.matches(".folio-search-result-link")) focus = "result";
    return { focus, scroll: window.scrollY };
  });
  await capture("returned");

  const nextResult = results.filter({ hasText: "岩盐校准记录乙" });
  const nextAlreadyFocused = await nextResult.evaluate(link => link === document.activeElement);
  const resumeTabs = nextAlreadyFocused ? 0 : await tabTo(page, nextResult);
  await expect(nextResult).toBeFocused();
  await expect(nextResult).toBeInViewport();
  await capture("keyboard-resumed");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === base + "salt-b/");
  await expect(page.getByRole("heading", { name: "岩盐校准记录乙" })).toBeVisible();
  await page.goBack();
  await queryMatches(query);
  await expect(input).toHaveValue(query);
  await assertResults();

  await input.fill(missing);
  await input.press("Enter");
  await queryMatches(missing);
  await expect(empty).toBeVisible();
  await expect(results).toHaveCount(0);
  await capture("empty");

  const receipt = { profile: testInfo.project.name, language: "zh-CN", query, tabs };
  process.stdout.write("F030_GENERATED_CHINESE " + JSON.stringify(receipt) + "\n");
  const returnReceipt = {
    profile: testInfo.project.name,
    focusAfterBack: restored.focus,
    scrollBeforeOpen: openedFromScroll,
    scrollAfterBack: restored.scroll,
    resumeTabs,
    openedPath: base + "salt-b/",
  };
  process.stdout.write(
    "F030_GENERATED_CHINESE_RETURN_KEYBOARD " + JSON.stringify(returnReceipt) + "\n"
  );
});

test("F030 displays progress for the Chinese generated pagination index", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Use the original Chinese content from the actual build");
  const query = "松脂摆锤";
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const status = root.locator("#folio-search-status");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");
  const phases: string[] = [];

  async function checkProgress(phase: string, shown: number, expected: RegExp) {
    await expect(results).toHaveCount(shown);
    await expect(status).toHaveText(expected);
    phases.push(await status.innerText());
    await status.scrollIntoViewIfNeeded();
    const box = await status.boundingBox();
    const view = page.viewportSize();
    if (!box || !view) throw new Error("Chinese pagination status is outside the capture viewport");
    const top = Math.max(0, Math.floor(box.y - 24));
    const bottom = Math.min(view.height, Math.ceil(box.y + box.height + 20));
    expect(bottom).toBeGreaterThan(top);
    await page.screenshot({
      path: testInfo.outputPath(
        "F030-search-generated-chinese-progress-" + testInfo.project.name + "-" + phase + ".png"
      ),
      clip: { x: 0, y: top, width: view.width, height: bottom - top },
      animations: "disabled",
    });
  }

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/zh-cn/search/?" + new URLSearchParams({ q: query }));
  await expect(root).toHaveAttribute("data-lang", "zh-CN");
  await expect(input).toHaveValue(query);
  await checkProgress("initial", 10, /^已显示 21 条结果中的 10 条（\d+ ms）$/);
  await input.focus();
  const tabsToMore = await tabTo(page, more);

  await page.keyboard.press("Enter");
  await checkProgress("middle", 20, /^已显示 21 条结果中的 20 条（\d+ ms）$/);
  await expect(more).toBeFocused();
  await more.scrollIntoViewIfNeeded();

  await page.keyboard.press("Enter");
  const terminal = results.last();
  await expect(terminal).toBeFocused();
  await expect(terminal).toBeInViewport();
  await expect(more).toBeHidden();
  await checkProgress("complete", 21, /^共找到 21 条结果（\d+ ms）$/);
  await expect(page).toHaveURL(
    url => url.pathname === "/zh-cn/search/" && url.searchParams.get("q") === query
  );
  const paths = await results.evaluateAll(links =>
    links.map(link => new URL((link as HTMLAnchorElement).href).pathname)
  );
  const expected = Array.from({ length: 21 }, (_, index) => {
    const label = String(index + 1).padStart(2, "0");
    return "/zh-cn/_folio-test/search-chinese/pendulum-" + label + "/";
  });
  expect([...paths].sort()).toEqual(expected);
  process.stdout.write(
    "F030_GENERATED_CHINESE_PAGINATION " +
      JSON.stringify({ profile: testInfo.project.name, tabsToMore, phases, paths }) +
      "\n"
  );
});

test("F030 reaches the last unique result in the generated search index", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Use the built pagination corpus in the available fixture");
  const query = "Copper Kite Workshop";
  const searchPath = "/_folio-test/search-pagination/";
  const input = page.locator("#folio-search-input");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");
  const status = page.locator("#folio-search-status");
  const paginationSummaries: string[] = [];

  const readPaths = () =>
    results.evaluateAll(links =>
      links.map(link => {
        const anchor = link as HTMLAnchorElement;
        return new URL(anchor.href).pathname;
      })
    );
  const snapshot = async (target: Locator, phase: string) => {
    const box = await target.boundingBox();
    const view = page.viewportSize();
    if (!box || !view) throw Error("Generated pagination capture viewport is missing");
    const top = Math.max(0, Math.floor(box.y - 38));
    const bottom = Math.min(view.height, Math.ceil(box.y + box.height + 22));
    expect(bottom).toBeGreaterThan(top);
    const filename = `F030-search-generated-pages-${testInfo.project.name}-${phase}.png`;
    await page.screenshot({
      path: testInfo.outputPath(filename),
      clip: { x: 0, y: top, width: view.width, height: bottom - top },
      animations: "disabled",
    });
  };

  const captureSummary = async (phase: string, shown: number) => {
    const expected =
      shown < 21
        ? new RegExp("^Showing " + shown + " of 21 results \\(\\d+ ms\\)$")
        : /^21 results \(\d+ ms\)$/;
    await expect(status).toHaveText(expected);
    paginationSummaries.push(await status.innerText());
    await status.scrollIntoViewIfNeeded();
    await snapshot(status, phase);
  };

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto(`/search/?q=${encodeURIComponent(query)}`);
  await expect(input).toHaveValue(query);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(results).toHaveCount(10);
  const first = await readPaths();
  expect(new Set(first).size).toBe(10);
  await captureSummary("status-initial", 10);
  await input.click();
  const initialTabs = await tabTo(page, more);
  await expect(more).toBeFocused();
  await expect(more).toBeInViewport();
  await snapshot(more, "initial");

  await page.keyboard.press("Enter");
  await expect(results).toHaveCount(20);
  await expect(more).toBeFocused();
  const second = await readPaths();
  expect(second.slice(0, 10)).toEqual(first);
  expect(new Set(second).size).toBe(20);
  await expect(more).not.toHaveAttribute("aria-disabled", "true");
  await captureSummary("status-middle", 20);
  await more.scrollIntoViewIfNeeded();
  await snapshot(more, "middle");

  await page.keyboard.press("Enter");
  await expect(results).toHaveCount(21);
  await expect(more).toBeHidden();
  const final = await readPaths();
  expect(final.slice(0, 20)).toEqual(second);
  const expected = Array.from({ length: 21 }, (_, index) => {
    const label = String(index + 1).padStart(2, "0");
    return `${searchPath}${label}/`;
  });
  expect([...final].sort()).toEqual(expected);
  const terminal = results.last();
  await expect(terminal).toBeFocused();
  await expect(terminal).toBeInViewport();
  expect(await terminal.evaluate(link => link.matches(":focus-visible"))).toBe(true);
  const inFront = await terminal.evaluate(link => {
    const rect = link.getBoundingClientRect();
    const left = Math.max(0, rect.left);
    const right = Math.min(innerWidth, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(innerHeight, rect.bottom);
    if (right <= left || bottom <= top) return false;
    return link.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
  });
  expect(inFront).toBe(true);
  await expect(input).toHaveValue(query);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  await snapshot(terminal, "terminal");

  const terminalTitle = await terminal.locator(".folio-search-result-title").innerText();
  const terminalPath = final[final.length - 1];
  const openedFromScroll = await page.evaluate(() => Math.round(window.scrollY));
  expect(openedFromScroll).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === terminalPath);
  const destination = page.getByRole("heading", { level: 1, name: terminalTitle, exact: true });
  await expect(destination).toBeInViewport();
  await snapshot(destination, "opened");

  await page.goBack();
  await expect(page).toHaveURL(
    url => url.pathname === "/search/" && url.searchParams.get("q") === query
  );
  await expect(input).toHaveValue(query);
  await expect(results.first()).toBeVisible();
  const returned = await readPaths();
  expect([first.length, second.length, final.length]).toContain(returned.length);
  expect(returned).toEqual(final.slice(0, returned.length));
  const nativeReturn = await input.evaluate(search => {
    const active = document.activeElement;
    let focus = "other";
    if (active === document.body) focus = "body";
    else if (active === search) focus = "input";
    else if (active?.id === "folio-search-more") focus = "load-more";
    else if (active?.matches(".folio-search-result-link")) focus = "result";
    return { focus, scroll: Math.round(window.scrollY) };
  });
  await page.screenshot({
    path: testInfo.outputPath(
      `F030-search-generated-pages-${testInfo.project.name}-native-return.png`
    ),
    animations: "disabled",
  });

  const recoveryTabs: number[] = [];
  for (const targetCount of [second.length, final.length]) {
    if (returned.length >= targetCount) continue;
    await expect(more).toBeVisible();
    const alreadyFocused = await more.evaluate(button => button === document.activeElement);
    recoveryTabs.push(alreadyFocused ? 0 : await tabTo(page, more));
    await expect(more).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(results).toHaveCount(targetCount);
    expect(await readPaths()).toEqual(final.slice(0, targetCount));
  }
  await expect(more).toBeHidden();
  const terminalAlreadyFocused = await terminal.evaluate(link => link === document.activeElement);
  const terminalRecoveryTabs = terminalAlreadyFocused ? 0 : await tabTo(page, terminal);
  await expect(terminal).toBeFocused();
  await expect(terminal).toBeInViewport();
  await snapshot(terminal, "recovered");

  await input.scrollIntoViewIfNeeded();
  await snapshot(input, "returned");
  await captureSummary("status-final", 21);

  const receipt = {
    profile: testInfo.project.name,
    initialTabs,
    counts: [first.length, second.length, final.length],
    unique: new Set(final).size,
    paginationSummaries,
    terminalFocused: true,
    terminalCenterHitsLink: inFront,
    terminalPath,
    returnedCount: returned.length,
    returnedQuery: query,
    openedFromScroll,
    nativeReturn,
    recoveryTabs,
    terminalRecoveryTabs,
  };
  process.stdout.write(`F030_GENERATED_PAGINATION ${JSON.stringify(receipt)}\n`);
});

test("F030 retries a failed fragment from the generated search index", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Use the built pagination corpus in the available fixture");
  const query = "Copper Kite Workshop";
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const status = page.locator("#folio-search-status");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");
  let failedFragment: string | undefined;

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.route(/\/pagefind\/fragment\/[^/?]+\.pf_fragment$/, async route => {
    if (!failedFragment) {
      failedFragment = route.request().url();
      await route.abort("failed");
      return;
    }
    await route.continue();
  });

  const snapshot = async (phase: string) => {
    const view = page.viewportSize();
    if (!view) throw Error("Generated fragment retry capture viewport is missing");
    const filename = "F030-search-generated-retry-" + testInfo.project.name + "-" + phase + ".png";
    await page.screenshot({
      path: testInfo.outputPath(filename),
      clip: { x: 0, y: 0, width: view.width, height: Math.min(view.height, 410) },
      animations: "disabled",
    });
  };

  await page.goto("/search/?q=" + encodeURIComponent(query));
  const unavailable = await root.getAttribute("data-unavailable");
  expect(unavailable).toBeTruthy();
  await expect(status).toHaveText(unavailable ?? "");
  expect(failedFragment).toBeDefined();
  await expect(results).toHaveCount(0);
  await expect(more).toBeHidden();
  await expect(input).toHaveValue(query);
  await snapshot("unavailable");

  const retry = page.waitForResponse(
    response => response.url() === failedFragment && response.ok()
  );
  await input.press("Enter");
  const response = await retry;
  await expect(results).toHaveCount(10);
  await expect(more).toBeVisible();
  await expect(status).not.toHaveText(unavailable ?? "");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(query);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const paths = await results.evaluateAll(links =>
    links.map(link => new URL((link as HTMLAnchorElement).href).pathname)
  );
  expect(new Set(paths).size).toBe(10);
  expect(paths.every(path => /^\/_folio-test\/search-pagination\/\d{2}\/$/.test(path))).toBe(true);
  await snapshot("recovered");

  const receipt = {
    profile: testInfo.project.name,
    failedFragment: new URL(response.url()).pathname,
    retryStatus: response.status(),
    counts: [0, paths.length],
    unique: new Set(paths).size,
    query,
  };
  process.stdout.write("F030_GENERATED_FRAGMENT_RETRY " + JSON.stringify(receipt) + "\n");
});

test("F030 records an index chunk interruption and retry", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original generated index with a network interruption");
  const query = "Copper Kite Workshop";
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const status = page.locator("#folio-search-status");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const empty = page.locator("#folio-search-empty");
  const more = page.locator("#folio-search-more");
  const failed = new Set<string>();
  let blockIndex = true;

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.route(/\/pagefind\/index\/[^/?]+\.pf_index$/, async route => {
    if (blockIndex) {
      failed.add(route.request().url());
      await route.abort("failed");
      return;
    }
    await route.continue();
  });

  const captureIndex = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search capture viewport is unavailable");
    const file = "F030-search-index-retry-" + testInfo.project.name + "-" + phase + ".png";
    await page.screenshot({
      path: testInfo.outputPath(file),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(410, viewport.height) },
      animations: "disabled",
    });
  };

  await page.goto("/search/?q=" + encodeURIComponent(query));
  const unavailable = await root.getAttribute("data-unavailable");
  expect(unavailable).toBeTruthy();
  await expect(status).toHaveText(unavailable ?? "");
  expect(failed.size).toBeGreaterThan(0);
  await expect(empty).toBeHidden();
  await expect(results).toHaveCount(0);
  await expect(more).toBeHidden();
  await expect(input).toHaveValue(query);
  const interruptedStatus = await status.innerText();
  await captureIndex("interrupted");

  blockIndex = false;
  const retry = page.waitForResponse(response => failed.has(response.url()) && response.ok());
  await input.press("Enter");
  const response = await retry;
  await expect(results).toHaveCount(10);
  await expect(status).toHaveText(/^Showing 10 of 21 results \(\d+ ms\)$/);
  await expect(more).toBeVisible();
  await expect(input).toBeFocused();
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  await captureIndex("recovered");

  const receipt = {
    profile: testInfo.project.name,
    failed: [...failed].map(url => new URL(url).pathname),
    retryStatus: response.status(),
    interruptedStatus,
    recoveredStatus: await status.innerText(),
  };
  process.stdout.write("F030_INDEX_RETRY " + JSON.stringify(receipt) + "\n");
});

const filterRetryCases = [
  {
    language: "en",
    path: "/search/",
    query: "Copper Kite Workshop",
    feature: "filter-retry",
    groupName: "workshop-track",
    values: ["Bridge", "Harbor", "Meadow"],
    warning: "Filters unavailable. Search again to retry.",
    summary: /^Showing 10 of 21 results \(\d+ ms\)$/,
    filteredPaths: Array.from(
      { length: 7 },
      (_, index) => "/_folio-test/search-pagination/0" + (index + 1) + "/"
    ),
  },
  {
    language: "zh-CN",
    path: "/zh-cn/search/",
    query: "松脂摆锤",
    feature: "chinese-filter-retry",
    groupName: "摆锤支架",
    values: ["铜座", "木座", "石座"],
    warning: "筛选暂不可用。重新提交搜索即可重试。",
    summary: /^已显示 21 条结果中的 10 条（\d+ ms）$/,
    filteredPaths: Array.from(
      { length: 7 },
      (_, index) => "/zh-cn/_folio-test/search-chinese/pendulum-0" + (index + 1) + "/"
    ),
  },
];

for (const fixture of filterRetryCases) {
  const title = "F030 retries an interrupted filter inventory on Enter";
  const name = fixture.language === "en" ? title : title + " in Chinese";
  test(name, async ({ page }, testInfo) => {
    test.skip(mode !== "available", "Original generated keyword and filter index");
    const { language, path, query, groupName, values } = fixture;
    const root = page.locator("#folio-search-root");
    const input = page.locator("#folio-search-input");
    const results = page.locator("#folio-search-results .folio-search-result-link");
    const previous = page.locator('#folio-search-results [data-folio-fixture-result="before"]');
    const status = page.locator("#folio-search-status");
    const filterStatus = page.locator("#folio-search-filter-status");
    const details = page.locator(".folio-search-filter-details");
    const group = page.locator(".folio-search-filter-group").filter({
      has: page.locator(`[data-filter-group="${groupName}"]`),
    });
    const filters = values.map(value => group.locator(`[data-filter-value="${value}"]`));
    const filterRequests: string[] = [];
    const failures = new Set<string>();
    const filterAsset = /\/pagefind\/filter\/[^/?]+\.pf_filter$/;
    let blockFilters = true;
    page.on("requestfailed", request => {
      if (filterAsset.test(request.url())) failures.add(request.url());
    });

    await page.goto("/");
    await choosePalette(page, palette(testInfo));
    await page.route(filterAsset, async route => {
      filterRequests.push(route.request().url());
      if (blockFilters) await route.abort("failed");
      else await route.continue();
    });

    const searchReady = async () => {
      await expect(results).toHaveCount(10);
      await expect(status).toHaveText(fixture.summary);
      await expect(input).toHaveValue(query);
      await expect(page).toHaveURL(
        url => url.pathname === path && url.searchParams.get("q") === query
      );
    };
    const captureFilterRetry = (phase: string) => {
      const file = `F030-search-${fixture.feature}-${testInfo.project.name}-${phase}.png`;
      return page.screenshot({ path: testInfo.outputPath(file), animations: "disabled" });
    };
    const openFilters = async () => {
      await expect(details).toBeVisible();
      if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
        await details.locator("summary").press("Enter");
      }
      for (const filter of filters) await expect(filter).toBeVisible();
    };

    await page.goto(path + "?" + new URLSearchParams({ q: query }));
    await expect(root).toHaveAttribute("data-lang", language);
    await searchReady();
    await page.waitForLoadState("networkidle");
    expect(failures.size).toBeGreaterThan(0);
    await expect(group).toHaveCount(0);
    await expect(filterStatus).toBeVisible();
    await expect(filterStatus).toHaveText(fixture.warning);
    await captureFilterRetry("interrupted");
    await results.first().evaluate(element => {
      element.setAttribute("data-folio-fixture-result", "before");
    });
    await expect(previous).toHaveCount(1);

    const requestsBefore = filterRequests.length;
    blockFilters = false;
    const recovery = page.waitForResponse(
      response => failures.has(response.url()) && response.ok()
    );
    await input.press("Enter");
    await expect(previous).toHaveCount(0);
    const response = await recovery;
    await searchReady();
    await openFilters();
    await expect(filterStatus).toBeEmpty();
    const requestsOnEnter = filterRequests.length - requestsBefore;
    expect(requestsOnEnter).toBeGreaterThan(0);
    await captureFilterRetry("after-enter");

    const [firstFilter] = filters;
    await firstFilter.press("Enter");
    await expect(results).toHaveCount(7);
    await expect(firstFilter).toHaveAttribute("aria-pressed", "true");
    const paths = await results.evaluateAll(links =>
      links.map(link => new URL((link as HTMLAnchorElement).href).pathname).sort()
    );
    expect(paths).toEqual(fixture.filteredPaths);

    const receipt = {
      language,
      profile: testInfo.project.name,
      failures: [...failures].map(url => new URL(url).pathname),
      requestsOnEnter,
      recovery: response.status(),
      filteredPaths: paths,
    };
    process.stdout.write("F030_FILTER_INDEX_RETRY " + JSON.stringify(receipt) + "\n");
  });
}

test("F030 intersects Pagefind filter groups", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Use the built pagination corpus in the available fixture");
  const query = "Copper Kite Workshop";
  const input = page.locator("#folio-search-input");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");
  const group = page.locator(".folio-search-filter-group").filter({
    has: page.locator('[data-filter-group="workshop-track"]'),
  });
  const bridge = group.locator('[data-filter-value="Bridge"]');
  const harbor = group.locator('[data-filter-value="Harbor"]');
  const meadow = group.locator('[data-filter-value="Meadow"]');
  const paper = page.locator('[data-filter-group="workshop-material"][data-filter-value="Paper"]');
  const details = page.locator(".folio-search-filter-details");
  const summary = details.locator("summary");

  const readPaths = () =>
    results.evaluateAll(links =>
      links.map(link => new URL((link as HTMLAnchorElement).href).pathname)
    );
  const pathsFor = (start: number, end: number) =>
    Array.from({ length: end - start + 1 }, (_, offset) => {
      const label = String(start + offset).padStart(2, "0");
      return "/_folio-test/search-pagination/" + label + "/";
    });
  const snapshot = (phase: string, target = group) =>
    target.screenshot({
      path: testInfo.outputPath(
        "F030-search-generated-filters-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/?q=" + encodeURIComponent(query));
  await expect(input).toHaveValue(query);
  await expect(results).toHaveCount(10);
  const first = await readPaths();
  await expect(bridge).toHaveCount(1);
  const collapsed = await details.evaluate(el => !(el as HTMLDetailsElement).open);
  await input.focus();
  const summaryTabs = await tabTo(page, summary);
  if (collapsed) await page.keyboard.press("Enter");
  await expect(group).toBeVisible();
  await expect(summary).toBeFocused();
  await expect(bridge).toHaveAttribute("aria-pressed", "false");
  await expect(harbor).toHaveAttribute("aria-pressed", "false");
  await expect(meadow).toHaveAttribute("aria-pressed", "false");
  await snapshot("initial");

  const trackTabs = await tabTo(page, bridge);
  await page.keyboard.press("Enter");
  await expect(bridge).toHaveAttribute("aria-pressed", "true");
  await expect(results).toHaveCount(7);
  await expect(more).toBeHidden();
  const bridgeOnly = await readPaths();
  expect([...bridgeOnly].sort()).toEqual(pathsFor(1, 7));
  await snapshot("single");

  await harbor.press("Enter");
  await expect(bridge).toHaveAttribute("aria-pressed", "true");
  await expect(harbor).toHaveAttribute("aria-pressed", "true");
  await expect(meadow).toHaveAttribute("aria-pressed", "false");
  await expect(results).toHaveCount(10);
  await expect(more).toBeVisible();
  await more.press("Enter");
  await expect(results).toHaveCount(14);
  await expect(more).toBeHidden();
  const union = await readPaths();
  expect([...union].sort()).toEqual(pathsFor(1, 14));
  await snapshot("union");

  await bridge.press("Enter");
  await expect(results).toHaveCount(7);
  const harborOnly = await readPaths();
  expect([...harborOnly].sort()).toEqual(pathsFor(8, 14));
  await harbor.press("Enter");
  await expect(results).toHaveCount(10);
  await expect(bridge).toHaveAttribute("aria-pressed", "false");
  await expect(harbor).toHaveAttribute("aria-pressed", "false");
  await expect(input).toHaveValue(query);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const cleared = await readPaths();
  expect(cleared).toEqual(first);
  await expect(paper).toHaveAttribute("aria-pressed", "false");
  await input.focus();
  const materialTabs = await tabTo(page, paper);
  await page.keyboard.press("Enter");
  await expect(paper).toHaveAttribute("aria-pressed", "true");

  await bridge.press("Enter");
  await expect(results).toHaveCount(4);
  await expect(more).toBeHidden();
  const intersection = await readPaths();
  expect([...intersection].sort()).toEqual(pathsFor(1, 7).filter((_, index) => index % 2 === 0));
  await snapshot("intersection", details);

  await harbor.press("Enter");
  await expect(results).toHaveCount(7);
  await expect(more).toBeHidden();
  const refinedUnion = await readPaths();
  expect([...refinedUnion].sort()).toEqual(pathsFor(1, 14).filter((_, index) => index % 2 === 0));
  await snapshot("refined-union", details);

  await bridge.press("Enter");
  await expect(results).toHaveCount(3);
  const harborPaper = await readPaths();
  expect([...harborPaper].sort()).toEqual(pathsFor(8, 14).filter((_, index) => index % 2 === 1));
  await paper.press("Enter");
  await expect(results).toHaveCount(7);
  expect([...(await readPaths())].sort()).toEqual(pathsFor(8, 14));
  await harbor.press("Enter");
  await expect(results).toHaveCount(10);
  await expect(paper).toHaveAttribute("aria-pressed", "false");
  await expect(harbor).toHaveAttribute("aria-pressed", "false");
  expect(await readPaths()).toEqual(first);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  await snapshot("cleared", details);

  const receipt = {
    profile: testInfo.project.name,
    mounted: [first.length, bridgeOnly.length, union.length, harborOnly.length, cleared.length],
    uniqueFiltered: new Set(union).size,
    refined: [intersection.length, refinedUnion.length, harborPaper.length],
    keyboardTabs: { summary: summaryTabs, track: trackTabs, material: materialTabs },
    query,
    initiallyCollapsed: collapsed,
  };
  process.stdout.write("F030_GENERATED_FILTERS " + JSON.stringify(receipt) + "\n");
});

test("F030 appends each delayed search result once", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "One original archive fixture with a delayed search index");
  let finishBatch = () => {};
  const batch = new Promise<void>(resolve => {
    finishBatch = resolve;
  });
  let seeRequest = () => {};
  const requested = new Promise<void>(resolve => {
    seeRequest = resolve;
  });
  await page.route("**/folio-fixture-pagination-release", async route => {
    seeRequest();
    await batch;
    await route.fulfill({ status: 204 });
  });
  const hold = async (requestPath: string) => {
    let release = () => {};
    const response = new Promise<void>(resolve => {
      release = resolve;
    });
    await page.route(requestPath, async route => {
      await response;
      await route.fulfill({ status: 204 });
    });
    return release;
  };
  const initializationPath = "**/folio-fixture-search-init";
  const finishInitialization = await hold(initializationPath);
  const staleRequestPath = "**/folio-fixture-pagination-stale";
  const replacementRequestPath = "**/folio-fixture-pagination-replacement";
  const replacementFinalPath = "**/folio-fixture-pagination-replacement-final";
  const finishReplacementFinal = await hold(replacementFinalPath);
  const finishStale = await hold(staleRequestPath);
  const finishReplacement = await hold(replacementRequestPath);

  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        let initialization;
        let instanceCount = 0;
        let pending;
        let stalePending;
        let replacementPending;
        let replacementFinalPending;
        let failLastPage = true;
        export function createInstance() {
          const id = String(++instanceCount);
          const root = document.documentElement;
          root.dataset.folioFixtureSearchInstances = id;
          return {
            async init() {
              initialization ??= fetch("/folio-fixture-search-init");
              await initialization;
            },
            async filters() {
              root.dataset.folioFixtureFilterInstance = id;
              return {};
            },
            async search(term) {
              root.dataset.folioFixtureQueryInstance = id;
              const stale = term === "stale fixture";
              const replacement = term === "replacement fixture";
              return {
                results: Array.from({ length: replacement ? 13 : 26 }, (_, index) => ({
                  async data() {
                    if (replacement && index >= 10) {
                      replacementFinalPending ??= fetch("/folio-fixture-pagination-replacement-final");
                      await replacementFinalPending;
                    } else if (replacement) {
                      replacementPending ??= fetch("/folio-fixture-pagination-replacement");
                      await replacementPending;
                    } else if (stale && index >= 10) {
                      stalePending ??= fetch("/folio-fixture-pagination-stale").then(() => {
                        requestAnimationFrame(() => {
                          document.documentElement.dataset.folioFixtureStaleFinished = "true";
                        });
                      });
                      await stalePending;
                    } else if (!stale && index >= 10 && index < 20) {
                      pending ??= fetch("/folio-fixture-pagination-release");
                      await pending;
                    }
                    if (!stale && !replacement && index === 20 && failLastPage) {
                      failLastPage = false;
                      throw new Error("Original fixture temporary failure");
                    }
                    return {
                      url: "/fixtures/search-pagination-" + (index + 1) + "/",
                      meta: {
                        title: (replacement ? "Replacement" : stale ? "Stale" : "Original") +
                          " result " + (index + 1),
                      },
                      excerpt: "Original example for search pagination.",
                    };
                  },
                })),
              };
            },
          };
        }
      `,
    })
  );

  const root = page.locator("html");
  const input = page.locator("#folio-search-input");
  const links = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");

  const capture = async (target: Locator, phase: string) => {
    const bounds = await target.boundingBox();
    const viewport = page.viewportSize();
    if (!bounds || !viewport) throw new Error("Search fixture viewport is unavailable");
    const y = Math.max(0, Math.floor(bounds.y - 70));
    const bottom = Math.min(viewport.height, Math.ceil(bounds.y + bounds.height + 120));
    expect(bottom).toBeGreaterThan(y);
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-pagination-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y, width: viewport.width, height: bottom - y },
      animations: "disabled",
    });
  };

  const initialization = page.waitForRequest(initializationPath);
  try {
    await page.goto("/search/");
    await initialization;
    await choosePalette(page, palette(testInfo));
    await expect(root).toHaveAttribute("data-theme", palette(testInfo));
    await input.fill("pagination fixture");
    await input.press("Enter");
    await expect(page).toHaveURL(url => url.searchParams.get("q") === "pagination fixture");
    await expect(links).toHaveCount(0);
    await capture(input, "initializing");
  } finally {
    finishInitialization();
  }
  await expect(links).toHaveCount(10);
  await expect(more).toBeVisible();

  await more.scrollIntoViewIfNeeded();
  await capture(more, "before");
  const box = await more.boundingBox();
  if (!box) throw new Error("Load more is missing from the fixture");
  try {
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    await requested;
    await expect(more).toHaveAttribute("aria-disabled", "true");
    await capture(more, "pending");
  } finally {
    finishBatch();
  }

  await expect.poll(() => links.count()).toBeGreaterThan(10);
  await page.evaluate(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  });
  try {
    await expect(links).toHaveCount(20, { timeout: 5000 });
    await expect(more).not.toHaveAttribute("aria-disabled", "true");
    const destinations = await links.evaluateAll(items => items.map(e => e.getAttribute("href")));
    expect(new Set(destinations).size).toBe(20);
  } finally {
    const lastRequested = links.nth(19);
    await lastRequested.evaluate(link =>
      link.scrollIntoView({ block: "center", behavior: "instant" })
    );
    await capture(lastRequested, "settled");
  }

  const status = page.locator("#folio-search-status");
  await expect(status).toHaveText(/^Showing 20 of 26 results \(\d+ ms\)$/);
  const elapsed = (await status.textContent())?.match(/\((\d+) ms\)$/)?.[1];
  expect(elapsed).toBeDefined();
  const unavailable = await page.locator(".folio-search-page").getAttribute("data-unavailable");
  expect(unavailable).toBeTruthy();
  await more.click();
  await expect(status).toHaveText(unavailable!);
  await expect(links).toHaveCount(20);
  await expect(more).toBeEnabled();

  await input.click();
  await expect(input).toBeFocused();
  const tabsFromSearchInput = await tabTo(page, more);
  await expect(more).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(links.nth(19)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(more).toBeFocused();
  await more.scrollIntoViewIfNeeded();
  await capture(more, "keyboard-before");
  await page.keyboard.press("Enter");
  await expect(links).toHaveCount(26);
  await expect(status).toHaveText(`26 results (${elapsed} ms)`);
  await expect(more).toBeHidden();
  const destinations = await links.evaluateAll(items => items.map(e => e.getAttribute("href")));
  expect(new Set(destinations).size).toBe(26);
  const firstFinalResult = links.nth(20);
  const focusAfterFinalPage = await firstFinalResult.evaluate(result =>
    document.activeElement === result ? "first-new-result" : document.activeElement?.tagName
  );
  const finalFocusVisible = await firstFinalResult.evaluate(
    result =>
      result.matches(":focus-visible") &&
      Number.parseFloat(getComputedStyle(result).outlineWidth) > 0
  );
  const finalFocusViewport = await firstFinalResult.evaluate(result => {
    const bounds = result.getBoundingClientRect();
    const top = Math.max(bounds.top, 0);
    const bottom = Math.min(bounds.bottom, innerHeight);
    const left = Math.max(bounds.left, 0);
    const right = Math.min(bounds.right, innerWidth);
    const inViewport = top < bottom && left < right;
    const hit = inViewport
      ? document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      : null;
    return { inViewport, exposed: result.contains(hit) };
  });
  expect(finalFocusViewport).toEqual({ inViewport: true, exposed: true });
  await capture(firstFinalResult, "keyboard-final");
  if (focusAfterFinalPage === "first-new-result") {
    await page.keyboard.press("Tab");
    await expect(links.nth(21)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(firstFinalResult).toBeFocused();
  }

  try {
    await input.fill("stale fixture");
    await input.press("Enter");
    await expect(links.first()).toContainText("Stale result 1");
    const staleRequest = page.waitForRequest(staleRequestPath);
    await more.click();
    await staleRequest;
    await expect(more).toHaveAttribute("aria-disabled", "true");

    const replacementRequest = page.waitForRequest(replacementRequestPath);
    await input.fill("replacement fixture");
    await input.press("Enter");
    await replacementRequest;
    await expect(links).toHaveCount(0);
    await expect(more).toBeHidden();

    finishStale();
    await expect(page.locator("html")).toHaveAttribute("data-folio-fixture-stale-finished", "true");
    await expect(links).toHaveCount(0);
    await expect(more).toHaveAttribute("aria-disabled", "true");
    await input.scrollIntoViewIfNeeded();
    await capture(input, "replacement-waiting");

    finishReplacement();
    await expect(links).toHaveCount(10);
    await expect(links.filter({ hasText: "Replacement result" })).toHaveCount(10);
    await expect(links.first()).toContainText("Replacement result 1");
    await expect(links.last()).toContainText("Replacement result 10");
    await expect(more).toBeEnabled();
    await expect(page).toHaveURL(url => url.searchParams.get("q") === "replacement fixture");
    await links.first().scrollIntoViewIfNeeded();
    await capture(links.first(), "replacement-settled");
  } finally {
    finishStale();
    finishReplacement();
  }

  expect(focusAfterFinalPage).toBe("first-new-result");
  expect(finalFocusVisible).toBe(true);

  await input.click();
  const retainedTabs = await tabTo(page, more);
  await expect(more).toBeFocused();
  const replacementFinal = page.waitForRequest(replacementFinalPath);
  try {
    await page.keyboard.press("Enter");
    await replacementFinal;
    await expect(more).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("replacement fixture");
    await expect(links).toHaveCount(10);
    await capture(input, "focus-retained-pending");
  } finally {
    finishReplacementFinal();
  }
  await expect(links).toHaveCount(13);
  await expect(links.last()).toContainText("Replacement result 13");
  await expect(more).toBeHidden();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("replacement fixture");
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "replacement fixture");
  await capture(input, "focus-retained-settled");
  const retainedReceipt = JSON.stringify({
    profile: testInfo.project.name,
    tabsFromSearchInput: retainedTabs,
    pendingCount: 10,
    settledCount: await links.count(),
    focusAfterFinalPage: "search-input",
  });
  process.stdout.write(`F030_PAGINATION_FOCUS_RETAINED ${retainedReceipt}\n`);

  const keyboardReceipt = JSON.stringify({
    profile: testInfo.project.name,
    tabsFromSearchInput,
    focusAfterFinalPage,
    finalFocusVisible,
    finalFocusViewport,
  });
  process.stdout.write(`F030_PAGINATION_KEYBOARD ${keyboardReceipt}\n`);
  await writeFile(
    testInfo.outputPath(`F030-search-pagination-${testInfo.project.name}-keyboard.json`),
    `${keyboardReceipt}\n`
  );

  const initializationReceipt = JSON.stringify({
    profile: testInfo.project.name,
    instances: await root.getAttribute("data-folio-fixture-search-instances"),
    filters: await root.getAttribute("data-folio-fixture-filter-instance"),
    search: await root.getAttribute("data-folio-fixture-query-instance"),
  });
  process.stdout.write(`F030_SEARCH_INITIALIZATION ${initializationReceipt}\n`);
  await expect(root).toHaveAttribute("data-folio-fixture-search-instances", "1");
  await expect(root).toHaveAttribute("data-folio-fixture-filter-instance", "1");
  await expect(root).toHaveAttribute("data-folio-fixture-query-instance", "1");
});

test("F030 opens the last-page search result with the keyboard", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original archive result on the last page");
  const query = "pagination activation fixture";
  const destination = "/archives/";
  const title = "Original archive result";
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search(term) {
              if (term !== ${JSON.stringify(query)}) return { results: [] };
              return {
                results: Array.from({ length: 11 }, (_, index) => ({
                  async data() {
                    return {
                      url: index === 10 ? ${JSON.stringify(destination)} : "/fixtures/activation-" + index + "/",
                      meta: { title: index === 10 ? ${JSON.stringify(title)} : "Original result " + (index + 1) },
                      excerpt: "Original fixture search summary.",
                    };
                  },
                })),
              };
            },
          };
        }
      `,
    })
  );

  const snapshot = async (target: Locator, phase: string) => {
    const box = await target.boundingBox();
    const viewport = page.viewportSize();
    if (!box || !viewport) throw Error("Original activation capture viewport is missing");
    const y = Math.max(0, Math.floor(box.y - 24));
    const bottom = Math.min(viewport.height, Math.ceil(box.y + box.height + 24));
    expect(bottom).toBeGreaterThan(y);
    const filename = `F030-search-pagination-activation-${testInfo.project.name}-${phase}.png`;
    await page.screenshot({
      path: testInfo.outputPath(filename),
      clip: { x: 0, y, width: viewport.width, height: bottom - y },
      animations: "disabled",
    });
  };
  await page.goto(`/search/?q=${encodeURIComponent(query)}`);
  await choosePalette(page, palette(testInfo));
  const input = page.locator("#folio-search-input");
  const results = page.locator("#folio-search-results .folio-search-result-link");
  const more = page.locator("#folio-search-more");
  await expect(input).toHaveValue(query);
  await expect(results).toHaveCount(10);
  await input.click();
  const tabs = await tabTo(page, more);
  await expect(more).toBeFocused();
  await expect(more).toBeInViewport();
  await snapshot(more, "pager");

  await page.keyboard.press("Enter");
  await expect(results).toHaveCount(11);
  await expect(more).toBeHidden();
  const archiveResult = results.nth(10);
  await expect(archiveResult.locator(".folio-search-result-title")).toHaveText(title);
  await expect(archiveResult).toHaveAccessibleName(new RegExp(title));
  await expect(archiveResult).toHaveAttribute("href", destination);
  await expect(archiveResult).toBeFocused();
  await expect(archiveResult).toBeInViewport();
  expect(await archiveResult.evaluate(link => link.matches(":focus-visible"))).toBe(true);
  await snapshot(archiveResult, "result");

  const readPosition = () =>
    page.evaluate(() => {
      const links = Array.from(
        document.querySelectorAll("#folio-search-results .folio-search-result-link")
      );
      const active = document.activeElement;
      return {
        active: active?.id || active?.tagName || null,
        activeResult: links.findIndex(link => link === active) + 1,
        count: links.length,
        scrollY: Math.round(window.scrollY),
      };
    });
  const beforeLeaving = await readPosition();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === destination);
  const archiveHeading = page.locator("main").getByRole("heading", { level: 1 });
  await expect(archiveHeading).toBeVisible();
  await expect(archiveHeading).toBeInViewport();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await snapshot(archiveHeading, "archive");

  await page.goBack();
  await expect(page).toHaveURL(
    url => url.pathname === "/search/" && url.searchParams.get("q") === query
  );
  await expect(input).toHaveValue(query);
  await expect(results.first()).toBeVisible();
  await expect.poll(() => results.count()).toBeGreaterThanOrEqual(10);
  const afterBack = await readPosition();
  const viewport = page.viewportSize();
  if (!viewport) throw Error("Original return capture viewport is missing");
  const filename = `F030-search-pagination-activation-${testInfo.project.name}-native-return.png`;
  await page.screenshot({
    path: testInfo.outputPath(filename),
    clip: { x: 0, y: 0, width: viewport.width, height: Math.min(300, viewport.height) },
    animations: "disabled",
  });
  await input.scrollIntoViewIfNeeded();
  await snapshot(input, "returned");

  let recoveryTabs: number | null = null;
  if (afterBack.count === 10) {
    await expect(more).toBeVisible();
    await input.click();
    recoveryTabs = await tabTo(page, more);
    await expect(more).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(archiveResult).toBeFocused();
    await expect(archiveResult).toBeInViewport();
  }
  await expect(results).toHaveCount(11);
  await expect(archiveResult).toHaveAttribute("href", destination);
  await expect(more).toBeHidden();
  const receipt = {
    profile: testInfo.project.name,
    tabs,
    destination,
    returnedQuery: await input.inputValue(),
    beforeLeaving,
    afterBack,
    recoveryTabs,
    countAfterRecovery: await results.count(),
  };
  await writeFile(
    testInfo.outputPath(`F030-search-pagination-activation-${testInfo.project.name}.json`),
    `${JSON.stringify(receipt)}\n`
  );
  process.stdout.write(`F030_PAGINATION_ACTIVATION ${JSON.stringify(receipt)}\n`);
});

test("F030 restores filters after Pagefind initialization fails", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with a failing first initialization");
  const query = "fixture recovery query";
  const resultTitle = "Recovered fixture result";
  const filteredTitle = "Filtered recovered fixture result";
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const calls = { initialized: [], searches: [] };
        const filterReads = [];
        let instances = 0;
        const publish = () => {
          document.documentElement.dataset.folioFixtureRetry = JSON.stringify(calls);
        };
        export function createInstance() {
          const id = ++instances;
          return {
            async init() {
              calls.initialized.push(id);
              publish();
              if (id !== 1) return;
              await new Promise(resolve => {
                document.addEventListener("folio-fixture-release-init-failure", resolve, { once: true });
              });
              throw new Error("Synthetic initialization failure");
            },
            async filters() {
              filterReads.push(id);
              document.documentElement.dataset.folioFixtureRetryFilterReads = JSON.stringify(filterReads);
              return { kind: { "fixture-note": 1 } };
            },
            async search(term, options) {
              const filters = options.filters;
              const selected = filters?.kind?.any?.includes("fixture-note");
              calls.searches.push(filters ? { id, term, filters } : { id, term });
              publish();
              return {
                results: [{
                  async data() {
                    return {
                      url: "/#fixture-search-recovered",
                      meta: { title: selected ? ${JSON.stringify(filteredTitle)} : ${JSON.stringify(resultTitle)} },
                      excerpt: "Original example for search initialization recovery.",
                    };
                  },
                }],
              };
            },
          };
        }
      `,
    })
  );

  await page.goto("/search/?" + new URLSearchParams({ q: query }));
  await choosePalette(page, palette(testInfo));
  const root = page.locator("#folio-search-root");
  const html = page.locator("html");
  const status = page.locator("#folio-search-status");
  const input = page.locator("#folio-search-input");
  const result = page.locator("#folio-search-results .folio-search-result-title");
  const filters = page.locator("#folio-search-filter-panel");
  const more = page.locator("#folio-search-more");
  const layouts: { phase: string; layout: ReturnType<typeof measureSearchRetryLayout> }[] = [];
  const phaseShot = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-retry-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
    if (phase !== "filtered") {
      layouts.push({
        phase,
        layout: await page.evaluate(measureSearchRetryLayout, { resultTitle, phase }),
      });
    }
  };

  await expect(html).toHaveAttribute("data-theme", palette(testInfo));
  const callsBeforeRetry = { initialized: [1], searches: [] };
  await expect(html).toHaveAttribute("data-folio-fixture-retry", JSON.stringify(callsBeforeRetry));
  const searching = await root.getAttribute("data-searching");
  if (!searching) throw new Error("Search fixture is missing the loading label");
  await expect(status).toHaveText(searching);
  await expect(input).toHaveValue(query);
  await phaseShot("initializing");

  await page.evaluate(() =>
    document.dispatchEvent(new Event("folio-fixture-release-init-failure"))
  );
  const unavailable = await root.getAttribute("data-unavailable");
  const devWarning = await root.getAttribute("data-dev-warning");
  if (!unavailable) throw new Error("Search fixture is missing the unavailable label");
  await expect
    .poll(async () => {
      const text = await status.textContent();
      return text !== null && (text === unavailable || text === devWarning);
    })
    .toBe(true);
  await expect(filters).toBeHidden();
  await expect(more).toBeHidden();
  await expect(result).toHaveCount(0);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  await expect(html).toHaveAttribute("data-folio-fixture-retry", JSON.stringify(callsBeforeRetry));
  await phaseShot("unavailable");

  await input.press("Enter");
  await expect(result).toHaveText(resultTitle);
  await expect(input).toHaveValue(query);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const callsAfterRetry = { initialized: [1, 2], searches: [{ id: 2, term: query }] };
  await expect(html).toHaveAttribute("data-folio-fixture-retry", JSON.stringify(callsAfterRetry));
  await expect(filters).toBeVisible();
  await expect(html).toHaveAttribute("data-folio-fixture-retry-filter-reads", "[2]");
  const details = filters.locator(".folio-search-filter-details");
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await details.locator("summary").click();
  }
  const chip = filters.locator('[data-filter-group="kind"][data-filter-value="fixture-note"]');
  await expect(chip).toBeVisible();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await phaseShot("recovered");

  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(result).toHaveText(filteredTitle);
  await expect(input).toHaveValue(query);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const callsAfterFilter = {
    initialized: [1, 2],
    searches: [
      ...callsAfterRetry.searches,
      { id: 2, term: query, filters: { kind: { any: ["fixture-note"] } } },
    ],
  };
  await expect(html).toHaveAttribute("data-folio-fixture-retry", JSON.stringify(callsAfterFilter));
  await expect(html).toHaveAttribute("data-folio-fixture-retry-filter-reads", "[2]");
  await phaseShot("filtered");

  const filterReadIds = await page.evaluate(() =>
    JSON.parse(document.documentElement.dataset.folioFixtureRetryFilterReads ?? "[]")
  );
  const receipt = { profile: testInfo.project.name, filterReadIds, phases: layouts };
  const layoutJson = JSON.stringify(receipt);
  await writeFile(
    testInfo.outputPath(`F030-search-retry-layout-${testInfo.project.name}.json`),
    layoutJson + "\n"
  );
  process.stdout.write(`F030_SEARCH_RETRY_LAYOUT ${layoutJson}\n`);
  process.stdout.write(
    `F030_SEARCH_RETRY ${JSON.stringify({ profile: testInfo.project.name, ...callsAfterFilter, filterReadIds })}\n`
  );
});

test("F030 retries filter loading without a keyword", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with a failing first initialization");
  const title = "Filter-only fixture result";
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const calls = { initialized: [], failures: [], filterReads: [], searches: [] };
        let instances = 0;
        const publish = () => {
          document.documentElement.dataset.folioFixtureBlankRetry = JSON.stringify(calls);
        };
        export function createInstance() {
          const id = ++instances;
          return {
            async init() {
              calls.initialized.push(id);
              publish();
              if (id !== 1) return;
              await new Promise(resolve => {
                document.addEventListener("folio-fixture-release-blank-init-failure", resolve, { once: true });
              });
              calls.failures.push(id);
              publish();
              throw new Error("Synthetic initialization failure");
            },
            async filters() {
              calls.filterReads.push(id);
              publish();
              return { kind: { "fixture-note": 1 } };
            },
            async search(term, options) {
              const filters = options.filters;
              calls.searches.push({ id, term, filters });
              publish();
              return { results: term === null && filters?.kind?.any?.includes("fixture-note") ? [{
                async data() {
                  return {
                    url: "/#fixture-filter-only", meta: { title: ${JSON.stringify(title)} },
                    excerpt: "Original example returned from a filter without a keyword.",
                  };
                },
              }] : [] };
            },
          };
        }
      `,
    })
  );
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const html = page.locator("html");
  const input = page.locator("#folio-search-input");
  const panel = page.locator("#folio-search-filter-panel");
  const clear = page.locator("#folio-search-clear");
  const status = page.locator("#folio-search-status");
  const result = page.locator("#folio-search-results .folio-search-result-title");
  const phases: { phase: string; layout: ReturnType<typeof measureSearchRetryLayout> }[] = [];
  const capture = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-retry-blank-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
    phases.push({
      phase,
      layout: await page.evaluate(measureSearchRetryLayout, { resultTitle: title, phase }),
    });
  };
  const before = { initialized: [1], failures: [], filterReads: [], searches: [] };
  await expect(html).toHaveAttribute("data-theme", palette(testInfo));
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(before));
  await page.evaluate(() => {
    document.dispatchEvent(new Event("folio-fixture-release-blank-init-failure"));
  });
  const failed = { ...before, failures: [1] };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(failed));
  await expect(input).toHaveValue("");
  await expect(status).toHaveText("");
  await expect(panel).toBeHidden();
  await expect(clear).toBeHidden();
  await expect(result).toHaveCount(0);
  const blankField = await input.evaluate(async element => {
    await document.fonts.ready;
    const field = element as HTMLInputElement;
    const inputStyle = getComputedStyle(field);
    const { fontStyle, fontWeight, fontSize, fontFamily, letterSpacing } = getComputedStyle(
      field,
      "::placeholder"
    );
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("Cannot measure the search placeholder");
    context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
    const spacing = Number.parseFloat(letterSpacing) || 0;
    const endPadding = Number.parseFloat(inputStyle.paddingInlineEnd);
    const contentWidth =
      field.clientWidth - Number.parseFloat(inputStyle.paddingInlineStart) - endPadding;
    const hint = field.placeholder;
    const hintWidth = context.measureText(hint).width + hint.length * spacing;
    return { contentWidth, endPadding, hintWidth };
  });
  expect(blankField.contentWidth).toBeGreaterThanOrEqual(blankField.hintWidth);
  await capture("unavailable");

  await input.press("Enter");
  const recovered = { ...failed, initialized: [1, 2], filterReads: [2] };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(recovered));
  await expect(panel).toBeVisible();
  await expect(result).toHaveCount(0);
  const details = panel.locator(".folio-search-filter-details");
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await details.locator("summary").click();
  }
  const chip = panel.locator('[data-filter-group="kind"][data-filter-value="fixture-note"]');
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await capture("recovered");

  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(result).toHaveText(title);
  await expect(input).toHaveValue("");
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  const filtered = {
    ...recovered,
    searches: [{ id: 2, term: null, filters: { kind: { any: ["fixture-note"] } } }],
  };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(filtered));
  await capture("filtered");

  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await input.fill("fixture keyword");
  await expect(clear).toBeVisible();
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(filtered));
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  await input.press("Enter");
  await expect(result).toHaveCount(0);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "fixture keyword");
  const keywordEndPadding = await input.evaluate(element =>
    Number.parseFloat(getComputedStyle(element).paddingInlineEnd)
  );
  expect(keywordEndPadding).toBeGreaterThan(blankField.endPadding);
  const inputBox = await input.boundingBox();
  const clearBox = await clear.boundingBox();
  if (!inputBox || !clearBox) throw new Error("Cannot measure the search Clear button");
  expect(clearBox.x).toBeGreaterThanOrEqual(inputBox.x + inputBox.width - keywordEndPadding);
  await capture("keyword");

  // The Chromium cancel icon used to be immediately before the reserved Clear inset.
  await page.mouse.click(
    inputBox.x + inputBox.width - keywordEndPadding - 10,
    inputBox.y + inputBox.height / 2
  );
  await expect(input).toHaveValue("fixture keyword");
  await clear.click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(clear).toBeHidden();
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(result).toHaveText(title);
  const cleared = {
    ...filtered,
    searches: [
      ...filtered.searches,
      { id: 2, term: "fixture keyword", filters: { kind: { any: ["fixture-note"] } } },
      ...filtered.searches,
    ],
  };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(cleared));
  await capture("cleared");

  await input.fill("   ");
  await expect(input).toHaveValue("   ");
  await expect(clear).toBeVisible();
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(cleared));
  await page.clock.runFor(220);
  const whitespace = { ...cleared, searches: [...cleared.searches, ...filtered.searches] };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(whitespace));
  await expect(clear).toBeVisible();
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  await expect(result).toHaveText(title);
  await capture("whitespace");

  await clear.click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(clear).toBeHidden();
  const finished = { ...whitespace, searches: [...whitespace.searches, ...filtered.searches] };
  await expect(html).toHaveAttribute("data-folio-fixture-blank-retry", JSON.stringify(finished));
  await page.clock.resume();

  const layout = { blankField, keywordEndPadding };
  process.stdout.write(
    `F030_BLANK_RETRY ${JSON.stringify({ profile: testInfo.project.name, ...finished, phases, layout })}\n`
  );
});

test("F030 records the layout of a long search filter label", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Use an original provider fixture for filter layout");
  const filter = "PendulumCalibrationAndAtmosphericPressureObservationNotesForTheWorkshopShelf";
  const query = "Workshop register";
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: [
        "export function createInstance() {",
        "  return {",
        "    async init() {},",
        "    async filters() { return { category: { [" + JSON.stringify(filter) + "]: 2 } }; },",
        "    async search(term, options) {",
        "      const selected = options?.filters?.category?.any ?? [];",
        "      document.documentElement.dataset.folioFixtureLongFilter = JSON.stringify({ term, selected });",
        "      const title = selected.length ? 'Recorded sample' : 'Workshop samples';",
        "      return { results: [{ async data() {",
        "        return { url: '/fixtures/filter-width/', meta: { title }, excerpt: 'Original workshop record.' };",
        "      } }] };",
        "    },",
        "  };",
        "}",
      ].join("\n"),
    })
  );
  const input = page.locator("#folio-search-input");
  const details = page.locator(".folio-search-filter-details");
  const summary = details.locator("summary");
  const chip = details.locator('[data-filter-value="' + filter + '"]');
  const result = page.locator("#folio-search-results .folio-search-result-title");

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/?" + new URLSearchParams({ q: query }));
  await expect(input).toHaveValue(query);
  await expect(result).toHaveText("Workshop samples");
  await expect(details).toBeVisible();
  await input.focus();
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await tabTo(page, summary);
    await page.keyboard.press("Enter");
  }
  await tabTo(page, chip);
  await expect(chip).toBeFocused();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await expect(chip.locator(".folio-search-chip-label")).toHaveText(filter);
  await expect(chip.locator(".folio-search-chip-n")).toHaveText("2");

  const measure = () =>
    chip.evaluate(button => {
      const label = button.querySelector(".folio-search-chip-label");
      const count = button.querySelector(".folio-search-chip-n");
      const panel = button.closest("#folio-search-filters");
      if (!label || !count || !panel) throw new Error("Expected the chip label, count and panel");
      const chipRect = button.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const countRect = count.getBoundingClientRect();
      const words = document.createRange();
      words.selectNodeContents(label);
      const labelRects = Array.from(words.getClientRects());
      const viewport = document.documentElement.clientWidth;
      const fitsInside = (inner: DOMRect, outer: DOMRect) =>
        inner.width > 0 && inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
      const separatesCount = labelRects.every(
        rect => rect.right <= countRect.left + 1 || rect.left >= countRect.right - 1
      );
      return {
        contained:
          fitsInside(chipRect, panelRect) &&
          fitsInside(countRect, chipRect) &&
          labelRects.every(rect => fitsInside(rect, chipRect)) &&
          separatesCount &&
          chipRect.left >= -1 &&
          chipRect.right <= viewport + 1,
        labelLines: labelRects.length,
        chip: [chipRect.left, chipRect.right],
        panel: [panelRect.left, panelRect.right],
        count: [countRect.left, countRect.right],
        viewport,
        scrollWidth: document.documentElement.scrollWidth,
        focusVisible: button.matches(":focus-visible"),
      };
    });
  const capture = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(
        "F030-search-filter-width-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });

  const focused = await measure();
  expect(focused.focusVisible).toBe(true);
  await capture("focused");

  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(chip).toBeFocused();
  await expect(result).toHaveText("Recorded sample");
  await expect(page.locator("html")).toHaveAttribute(
    "data-folio-fixture-long-filter",
    JSON.stringify({ term: query, selected: [filter] })
  );
  const selected = await measure();
  await capture("selected");
  expect(focused.labelLines).toBeGreaterThan(1);
  expect(selected.labelLines).toBeGreaterThan(1);
  expect(focused.contained).toBe(true);
  expect(selected.contained).toBe(true);
  expect(focused.scrollWidth).toBeLessThanOrEqual(focused.viewport);
  expect(selected.scrollWidth).toBeLessThanOrEqual(selected.viewport);
  const receipt = { profile: testInfo.project.name, focused, selected };
  process.stdout.write("F030_FILTER_WIDTH " + JSON.stringify(receipt) + "\n");
});

test("F030 applies a category to the latest search input", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with an indexed category");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const calls = [];
        export function createInstance() {
          return {
            async init() {},
            async filters() { return { category: { "fixture-topic": 2 } }; },
            async search(term, options) {
              const categories = options.filters?.category?.any ?? [];
              calls.push({ term, categories });
              document.documentElement.dataset.folioFixtureFilterCalls = JSON.stringify(calls);
              return {
                results: [{
                  async data() {
                    return {
                      url: "/fixtures/search-filter/",
                      meta: { title: term + (categories.length ? " filtered result" : " result") },
                      excerpt: "Original example for search filters.",
                    };
                  },
                }],
              };
            },
          };
        }
      `,
    })
  );

  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));

  const details = page.locator(".folio-search-filter-details");
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await details.locator("summary").click();
  }
  const chip = page.locator('[data-filter-group="category"][data-filter-value="fixture-topic"]');
  const input = page.locator("#folio-search-input");
  const result = page.locator("#folio-search-results .folio-search-result-title");
  await expect(chip).toBeVisible();
  await input.fill("initial topic");
  await input.press("Enter");
  await expect(result).toHaveText("initial topic result");

  const captureFilter = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-filter-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
  };
  await captureFilter("initial");

  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await input.fill("updated topic");
  await chip.press("Enter");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => result.textContent()).toMatch(/filtered result$/);
  const immediateQuery = new URL(page.url()).searchParams.get("q");
  const immediateTitle = await result.textContent();
  await captureFilter("selected");
  await page.clock.runFor(250);
  await page.clock.resume();
  await expect(result).toHaveText("updated topic filtered result");

  const rawCalls = await page.locator("html").getAttribute("data-folio-fixture-filter-calls");
  if (!rawCalls) throw new Error("Search filter fixture did not record any calls");
  const calls = JSON.parse(rawCalls);
  const receipt = JSON.stringify({
    profile: testInfo.project.name,
    immediateQuery,
    immediateTitle,
    calls,
  });
  process.stdout.write(`F030_FILTER_QUERY ${receipt}\n`);
  expect(immediateQuery).toBe("updated topic");
  expect(immediateTitle).toBe("updated topic filtered result");
  expect(calls).toEqual([
    { term: "initial topic", categories: [] },
    { term: "updated topic", categories: ["fixture-topic"] },
  ]);
});

test("F030 keeps the latest query when an older search response finishes last", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available", "Original search fixture for reordered query responses");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const started = [];
        const finished = [];
        const pending = new Map();
        const pageReads = [];
        document.addEventListener("folio-fixture-release-search", event => {
          const release = pending.get(event.detail);
          if (!release) return;
          pending.delete(event.detail);
          release();
        });
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search(term) {
              started.push(term);
              document.documentElement.dataset.fixtureSearchStarted = JSON.stringify(started);
              await new Promise(resolve => pending.set(term, resolve));
              finished.push(term);
              document.documentElement.dataset.fixtureSearchFinished = JSON.stringify(finished);
              const paged = term === "paged fixture query";
              return {
                results: Array.from({ length: paged ? 11 : 1 }, (_, index) => ({
                  async data() {
                    if (index >= 10) {
                      pageReads.push(term);
                      document.documentElement.dataset.fixtureSearchPageReads = JSON.stringify(pageReads);
                    }
                    return {
                      url: paged ? "/#fixture-result-" + (index + 1) : "/",
                      meta: { title: term + " fixture result" + (paged ? " " + (index + 1) : "") },
                      excerpt: "Original example for delayed query responses.",
                    };
                  },
                })),
              };
            },
          };
        }
      `,
    })
  );

  await page.clock.install();
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", palette(testInfo));
  const input = page.locator("#folio-search-input");
  const result = page.locator("#folio-search-results .folio-search-result-title");
  const status = page.locator("#folio-search-status");
  const earlier = "older fixture query";
  const later = "newer fixture query";
  const release = (term: string) =>
    page.evaluate(value => {
      document.dispatchEvent(new CustomEvent("folio-fixture-release-search", { detail: value }));
    }, term);
  const captureOrder = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(`F030-search-order-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });

  await input.fill(earlier);
  await input.press("Enter");
  await expect(root).toHaveAttribute("data-fixture-search-started", JSON.stringify([earlier]));
  await input.fill(later);
  await input.press("Enter");
  const started = [earlier, later];
  const finished = [later, earlier];
  await expect(root).toHaveAttribute("data-fixture-search-started", JSON.stringify(started));
  await release(later);
  await expect(root).toHaveAttribute("data-fixture-search-finished", JSON.stringify([later]));
  await expect(result).toHaveText(later + " fixture result");
  const latestStatus = await status.textContent();
  await captureOrder("newer");

  await release(earlier);
  await expect(root).toHaveAttribute("data-fixture-search-finished", JSON.stringify(finished));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  await expect(input).toHaveValue(later);
  await expect(page).toHaveURL(url => url.searchParams.get("q") === later);
  await expect(result).toHaveText(later + " fixture result");
  await expect(status).toHaveText(latestStatus ?? "");
  await expect(root).toHaveAttribute("data-fixture-search-started", JSON.stringify(started));
  await captureOrder("older-settled");

  const receipt = { profile: testInfo.project.name, started, finished, visible: later };
  process.stdout.write(`F030_SEARCH_ORDER ${JSON.stringify(receipt)}\n`);

  const pending = "pending fixture query";
  const edited = "edited fixture query";
  const startedWhilePending = [...started, pending];
  await input.fill(pending);
  await input.press("Enter");
  await expect(root).toHaveAttribute(
    "data-fixture-search-started",
    JSON.stringify(startedWhilePending)
  );
  const pauseAt = await page.evaluate(() => Date.now() + 1000);
  await page.clock.pauseAt(pauseAt);

  try {
    await input.fill(edited);
    await expect(input).toHaveValue(edited);
    await release(pending);
    await page.clock.runFor(20);
    await expect(root).toHaveAttribute(
      "data-fixture-search-finished",
      JSON.stringify([...finished, pending])
    );
    await expect(page).toHaveURL(url => url.searchParams.get("q") === pending);
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify(startedWhilePending)
    );
    const visibleDuringDebounce = await result.allTextContents();
    await captureOrder("before-debounce");

    await page.clock.runFor(199);
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify(startedWhilePending)
    );
    await page.clock.runFor(1);
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify([...startedWhilePending, edited])
    );
    await expect(page).toHaveURL(url => url.searchParams.get("q") === edited);
    await release(edited);
    await expect(result).toHaveText(edited + " fixture result");
    await captureOrder("debounced");

    const visibleAfterDebounce = await result.allTextContents();

    const paged = "paged fixture query";
    const editedPage = "edited pagination query";
    const more = page.locator("#folio-search-more");
    const startedWhilePaged = [...startedWhilePending, edited, paged];
    await input.fill(paged);
    await input.press("Enter");
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify(startedWhilePaged)
    );
    await release(paged);
    await expect(result).toHaveCount(10);
    await expect(more).toBeVisible();

    await input.fill(editedPage);
    await expect(input).toHaveValue(editedPage);
    await more.press("Enter");
    await page.clock.runFor(20);
    await expect(page).toHaveURL(url => url.searchParams.get("q") === paged);
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify(startedWhilePaged)
    );
    const additionalPagesDuringDebounce = JSON.parse(
      (await root.getAttribute("data-fixture-search-page-reads")) ?? "[]"
    );
    const previousRowsDuringDebounce = await result.count();
    await captureOrder("pager-before-debounce");

    await page.clock.runFor(200);
    await expect(root).toHaveAttribute(
      "data-fixture-search-started",
      JSON.stringify([...startedWhilePaged, editedPage])
    );
    await expect(page).toHaveURL(url => url.searchParams.get("q") === editedPage);
    await release(editedPage);
    await expect(result).toHaveText(editedPage + " fixture result");
    await captureOrder("pager-debounced");

    const debounceReceipt = {
      profile: testInfo.project.name,
      visibleDuringDebounce,
      visibleAfterDebounce,
      additionalPagesDuringDebounce,
      previousRowsDuringDebounce,
      visibleAfterPaginationQuery: await result.allTextContents(),
    };
    process.stdout.write(`F030_SEARCH_DEBOUNCE ${JSON.stringify(debounceReceipt)}\n`);
    expect(visibleDuringDebounce).toEqual([]);
    expect(additionalPagesDuringDebounce).toEqual([]);
    expect(previousRowsDuringDebounce).toBe(10);
  } finally {
    await page.clock.resume();
  }
});

test("F030 searches only the committed IME input", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture for input composition");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const calls = [];
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search(term) {
              calls.push(term);
              document.documentElement.dataset.folioFixtureImeCalls = JSON.stringify(calls);
              return {
                results: [{
                  async data() {
                    return {
                      url: "/",
                      meta: { title: term + " fixture result" },
                      excerpt: "Original example for input composition.",
                    };
                  },
                }],
              };
            },
          };
        }
      `,
    })
  );

  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  const input = page.locator("#folio-search-input");
  const result = page.locator("#folio-search-results .folio-search-result-title");
  await input.focus();
  await page.evaluate(() => {
    const root = document.documentElement;
    for (const type of ["compositionstart", "compositionend", "input"]) {
      document.addEventListener(
        type,
        event => {
          if (!(event.target instanceof HTMLInputElement)) return;
          if (event.target.id !== "folio-search-input") return;
          const composing = event instanceof InputEvent ? event.isComposing : null;
          const events = JSON.parse(root.dataset.folioFixtureImeEvents ?? "[]");
          events.push({ type, trusted: event.isTrusted, composing });
          root.dataset.folioFixtureImeEvents = JSON.stringify(events);
        },
        true
      );
    }
  });
  const searchState = () =>
    page.evaluate(() => ({
      query: new URLSearchParams(location.search).get("q"),
      calls: JSON.parse(document.documentElement.dataset.folioFixtureImeCalls ?? "[]"),
    }));
  const captureIme = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(`F030-search-ime-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.imeSetComposition", { text: "zhong", selectionStart: 5, selectionEnd: 5 });
  await expect(input).toHaveValue("zhong");
  await page.clock.runFor(250);
  const composing = await searchState();
  await captureIme("composing");

  await cdp.send("Input.insertText", { text: "中文" });
  await expect(input).toHaveValue("中文");
  await page.clock.runFor(250);
  await expect(result).toHaveText("中文 fixture result");
  const committed = await searchState();
  await captureIme("committed");
  const events = await page.evaluate(() =>
    JSON.parse(document.documentElement.dataset.folioFixtureImeEvents ?? "[]")
  );
  const receipt = { profile: testInfo.project.name, composing, committed, events };
  process.stdout.write(`F030_SEARCH_IME ${JSON.stringify(receipt)}\n`);
  expect(events).toContainEqual({ type: "compositionstart", trusted: true, composing: null });
  expect(events).toContainEqual({ type: "input", trusted: true, composing: true });
  expect(events).toEqual(
    expect.arrayContaining([expect.objectContaining({ type: "compositionend" })])
  );
  expect(composing).toEqual({ query: null, calls: [] });
  expect(committed).toEqual({ query: "中文", calls: ["中文"] });
});

test("F030 follows the URL on a persisted search route", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with repeated search route navigation");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search() {
              return { results: [{
                async data() {
                  return {
                    url: "/",
                    meta: { title: "Original route history result" },
                    excerpt: "An original result on the fixture search route.",
                  };
                },
              }] };
            },
          };
        }
      `,
    })
  );
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const html = page.locator("html");
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const clear = page.locator("#folio-search-clear");
  const result = page.getByRole("link", { name: "Original route history result" });
  const searchLink = page.locator("site-search a.folio-search-link").first();
  const query = "route history fixture";
  const onSearch = (url: URL) => url.pathname.replace(/\/$/, "") === "/search";
  const capture = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-route-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
  };
  const markNavigation = (phase: string) =>
    page.evaluate(value => {
      document.addEventListener(
        "astro:page-load",
        () => {
          document.documentElement.dataset.folioSearchFixtureArrival = value;
        },
        { once: true }
      );
    }, phase);

  await expect(html).toHaveAttribute("data-theme", palette(testInfo));
  await expect(searchLink).toHaveAttribute("href", /\/search\/?$/);
  await input.fill(query);
  await input.press("Enter");
  await expect(result).toBeVisible();
  await expect(page).toHaveURL(url => onSearch(url) && url.searchParams.get("q") === query);
  await root.evaluate(element => element.setAttribute("data-folio-fixture-persisted", "search"));
  await capture("submitted");

  await markNavigation("blank");
  await searchLink.click();
  await expect(page).toHaveURL(url => onSearch(url) && !url.searchParams.has("q"));
  await expect(html).toHaveAttribute("data-folio-search-fixture-arrival", "blank");
  await expect(input).toHaveValue("");
  await expect(result).toHaveCount(0);
  await expect(clear).toBeHidden();
  const blank = {
    retainedForm: (await root.getAttribute("data-folio-fixture-persisted")) === "search",
    retainedQuery: (await input.inputValue()) === query,
    resultVisible: await result.isVisible(),
    clearVisible: await clear.isVisible(),
  };
  await capture("blank-route");

  await markNavigation("back");
  await page.goBack();
  await expect(page).toHaveURL(url => onSearch(url) && url.searchParams.get("q") === query);
  await expect(html).toHaveAttribute("data-folio-search-fixture-arrival", "back");
  await expect(input).toHaveValue(query);
  await expect(result).toBeVisible();
  await capture("back");
  const receipt = JSON.stringify({ profile: testInfo.project.name, blank });
  process.stdout.write(`F030_SEARCH_ROUTE ${receipt}\n`);
  expect(blank).toEqual({
    retainedForm: true,
    retainedQuery: false,
    resultVisible: false,
    clearVisible: false,
  });
});

test("F030 leaves pending search edits on Search", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with an edit pending at departure");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search() {
              return { results: [{
                async data() {
                  return {
                    url: "/",
                    meta: { title: "Original search departure result" },
                    excerpt: "Open the synthetic homepage from Search.",
                  };
                },
              }] };
            },
          };
        }
      `,
    })
  );
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const result = page.getByRole("link", { name: "Original search departure result" });
  const committed = "submitted fixture query";
  const edit = "unsubmitted fixture edit";
  const snapshot = () =>
    page.evaluate(() => ({
      query: new URLSearchParams(location.search).get("q"),
      saved: sessionStorage.getItem("folio-search-back"),
    }));
  const screenshot = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-departure-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
  };

  await input.fill(committed);
  await input.press("Enter");
  await expect(result).toBeVisible();
  const before = await snapshot();
  expect(before.query).toBe(committed);
  await root.evaluate(element => {
    const originalSetTimeout = window.setTimeout;
    window.setTimeout = (handler, delay, ...args) => {
      if (delay !== 220 || typeof handler !== "function") {
        return originalSetTimeout(handler, delay, ...args);
      }
      window.setTimeout = originalSetTimeout;
      const handle = originalSetTimeout(handler, 30_000, ...args);
      element.setAttribute("data-folio-fixture-edit-queued", "true");
      document.addEventListener(
        "folio-fixture-release-search-edit",
        () => {
          clearTimeout(handle);
          document.documentElement.dataset.folioFixtureEditReleased = "true";
          handler(...args);
        },
        { once: true }
      );
      return handle;
    };
  });
  await input.fill(edit);
  await expect(root).toHaveAttribute("data-folio-fixture-edit-queued", "true");
  expect(await snapshot()).toEqual(before);
  await screenshot("queued");

  await result.click();
  await expect(page).toHaveURL(url => url.pathname === "/");
  await expect(root).toHaveCount(0);
  await page.evaluate(() => {
    document.dispatchEvent(new Event("folio-fixture-release-search-edit"));
  });
  await expect(page.locator("html")).toHaveAttribute("data-folio-fixture-edit-released", "true");
  const landed = await snapshot();
  await screenshot("landed");

  await page.goBack();
  await expect(input).toHaveValue(committed);
  await expect(result).toBeVisible();
  await screenshot("back");
  const returned = await snapshot();
  const receipt = { profile: testInfo.project.name, before, landed, returned };
  process.stdout.write(`F030_SEARCH_DEPARTURE ${JSON.stringify(receipt)}\n`);
  expect(returned).toEqual(before);
  expect(landed).toEqual({ query: null, saved: before.saved });
});

test("F030 keeps an explicitly empty query empty on return", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original archive with a saved Search return address");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search() {
              return { results: [{
                async data() {
                  return {
                    url: "/",
                    meta: { title: "Original blank query result" },
                    excerpt: "A result for the previously submitted query.",
                  };
                },
              }] };
            },
          };
        }
      `,
    })
  );

  const input = page.locator("#folio-search-input");
  const result = page.getByRole("link", { name: "Original blank query result" });
  const html = page.locator("html");
  const query = "saved original query";
  const marker = "explicit-blank";
  const snapshot = () =>
    page.evaluate(() => ({
      query: new URLSearchParams(location.search).get("q"),
      marker: new URLSearchParams(location.search).get("fixture"),
      saved: sessionStorage.getItem("folio-search-back"),
    }));
  const captureBlank = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(`F030-search-blank-entry-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });

  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  await input.fill(query);
  await input.press("Enter");
  await expect(result).toBeVisible();
  const submitted = await snapshot();
  expect(submitted.query).toBe(query);
  expect(submitted.saved).toContain("q=");

  await page.goto("/search/");
  await expect(input).toHaveValue("");
  expect(await snapshot()).toEqual({ query: null, marker: null, saved: submitted.saved });

  await page.goto("/search/?" + new URLSearchParams({ q: "", fixture: marker }));
  await expect(html).toHaveAttribute("data-theme", palette(testInfo));
  await expect(input).toHaveValue("");
  await expect(result).toHaveCount(0);
  const opened = await snapshot();
  const canonical = new URL(page.url());
  expect(opened).toEqual({
    query: null,
    marker,
    saved: canonical.pathname + canonical.search,
  });
  await captureBlank("opened");

  await page.locator('.folio-swap-title a[href="/"]:visible').first().click();
  await expect(page).toHaveURL(url => url.pathname === "/");
  await expect(input).toHaveCount(0);
  const searchLink = page.locator("site-search a.folio-search-link").first();
  await expect(searchLink).toHaveAttribute("href", /\/search\/?\?/);
  const header = await searchLink.evaluate(link => {
    const address = new URL(link.getAttribute("href") ?? "", location.href);
    return { query: address.searchParams.get("q"), marker: address.searchParams.get("fixture") };
  });
  await captureBlank("home");

  await searchLink.click();
  await expect(page).toHaveURL(url => url.searchParams.get("fixture") === marker);
  await expect(input).toHaveValue("");
  await expect(result).toHaveCount(0);
  const returned = await snapshot();
  await captureBlank("return");

  const receipt = { profile: testInfo.project.name, opened, header, returned };
  process.stdout.write(`F030_SEARCH_BLANK_ENTRY ${JSON.stringify(receipt)}\n`);
  expect(header).toEqual({ query: null, marker });
  expect(returned).toEqual(opened);
});

test("F030 records filter-only results across browser Back", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original category results without a query");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return { category: { "route-history-bench": 1 } }; },
            async search(term, options) {
              const categories = options?.filters?.category?.any ?? [];
              return { results: term === null && categories.includes("route-history-bench") ? [{
                async data() {
                  return {
                    url: "/",
                    meta: { title: "Bench notebook result" },
                    excerpt: "Original category-only history fixture.",
                  };
                },
              }] : [] };
            },
          };
        }
      `,
    })
  );
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const details = page.locator(".folio-search-filter-details");
  const summary = details.locator("summary");
  const chip = details.locator('[data-filter-value="route-history-bench"]');
  const links = page.locator("#folio-search-results .folio-search-result-link");
  const capture = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(
        "F030-search-filter-history-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/");
  await expect(input).toHaveValue("");
  await root.evaluate(element => {
    element.setAttribute("data-folio-fixture-first-filter-page", "true");
    history.replaceState({ ...history.state, filterFixtureMarker: "preserved" }, "");
  });
  await expect(details).toBeVisible();
  await input.focus();
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await tabTo(page, summary);
    await page.keyboard.press("Enter");
  }
  await tabTo(page, chip);
  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toContainText("Bench notebook result");
  await expect(page).toHaveURL(url => url.pathname === "/search/" && !url.searchParams.has("q"));
  await capture("filtered");

  await tabTo(page, links.first());
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/");
  await expect(root).toHaveCount(0);
  await capture("opened");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/search/" && !url.searchParams.has("q"));
  await expect(root).not.toHaveAttribute("data-folio-fixture-first-filter-page", "true");
  await expect(input).toHaveValue("");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toContainText("Bench notebook result");
  const marker = await page.evaluate(() => history.state?.filterFixtureMarker);
  expect(marker).toBe("preserved");
  await capture("returned");
  const returned = { pressed: await chip.getAttribute("aria-pressed"), count: await links.count() };

  await links.first().click();
  await expect(page).toHaveURL(url => url.pathname === "/");
  await page.goto("/search/");
  await expect(input).toHaveValue("");
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await expect(links).toHaveCount(0);
  const freshMarker = await page.evaluate(() => history.state?.filterFixtureMarker);
  expect(freshMarker).toBeUndefined();
  const receipt = { profile: testInfo.project.name, returned, freshCount: await links.count() };
  process.stdout.write("F030_FILTER_HISTORY " + JSON.stringify(receipt) + "\n");
});

test("F030 reveals the active category branch across browser Back", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original generated four-level category fixture");
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const details = page.locator(".folio-search-filter-details");
  const summary = details.locator("summary");
  const tree = details.locator(".folio-search-cat-tree");
  const category = "depth-fixture/level-two/level-three/level-four";
  const leaf = tree.locator(`[data-filter-value="${category}"]`);
  const unrelated = tree.getByRole("button", { name: "Synthetic samples", exact: true });
  const labels = ["Nested samples", "Research collection", "Notes collection"];
  const ancestors = labels.map(name => tree.getByRole("button", { name, exact: true }));
  const links = page.locator("#folio-search-results .folio-search-result-link");
  const note = `/${category}/deep-note/`;
  const captureTree = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(
        "F030-search-tree-history-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });
  const openFilters = async () => {
    await expect(details).toBeVisible();
    if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
      await summary.press("Enter");
    }
  };
  const expandAncestors = async () => {
    for (const toggle of ancestors) {
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.press("Enter");
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    }
  };

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/");
  await root.evaluate(element => element.setAttribute("data-folio-fixture-before-tree", "true"));
  await openFilters();
  await expect(leaf).toBeHidden();
  await expect(unrelated).toHaveAttribute("aria-expanded", "false");
  await expandAncestors();
  await expect(leaf).toBeVisible();
  await leaf.press("Enter");
  await expect(leaf).toHaveAttribute("aria-pressed", "true");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toHaveAttribute("href", note);
  await expect(page).toHaveURL(url => url.pathname === "/search/" && !url.searchParams.has("q"));
  await input.scrollIntoViewIfNeeded();
  await captureTree("filtered");

  await links.first().press("Enter");
  await expect(page).toHaveURL(url => url.pathname === note);
  await expect(root).toHaveCount(0);
  await captureTree("opened");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/search/" && !url.searchParams.has("q"));
  await expect(root).not.toHaveAttribute("data-folio-fixture-before-tree", "true");
  await expect(input).toHaveValue("");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toHaveAttribute("href", note);
  await openFilters();
  await expect(leaf).toHaveAttribute("aria-pressed", "true");
  await expect(unrelated).toHaveAttribute("aria-expanded", "false");
  await input.scrollIntoViewIfNeeded();
  await captureTree("returned");

  const visibleOnReturn = await leaf.isVisible();
  const receipt = { profile: testInfo.project.name, visibleOnReturn };
  process.stdout.write("F030_TREE_HISTORY " + JSON.stringify(receipt) + "\n");
  expect(visibleOnReturn).toBe(true);
  for (const toggle of ancestors) {
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
  await leaf.press("Enter");
  await expect(leaf).toHaveAttribute("aria-pressed", "false");
  await expect(links).toHaveCount(0);
  await expect(page.locator("#folio-search-status")).toHaveText("");
});

test("F030 isolates filters between persisted Search entries", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original generated Search history fixture");
  const root = page.locator("#folio-search-root");
  const html = page.locator("html");
  const input = page.locator("#folio-search-input");
  const details = page.locator(".folio-search-filter-details");
  const searchLink = page.locator("site-search a.folio-search-link").first();
  const tree = details.locator(".folio-search-cat-tree");
  const category = "depth-fixture/level-two/level-three/level-four";
  const leaf = tree.locator(`[data-filter-value="${category}"]`);
  const reading = tree.locator('[data-filter-value="fixtures/reading"]');
  const labels = ["Nested samples", "Research collection", "Notes collection"];
  const ancestors = labels.map(name => tree.getByRole("button", { name, exact: true }));
  const samples = tree.getByRole("button", { name: "Synthetic samples", exact: true });
  const links = page.locator("#folio-search-results .folio-search-result-link");
  const firstQuery = "Nested study note";
  const secondQuery = "Reading sample";
  const nestedNote = `/${category}/deep-note/`;
  const readingNote = "/fixtures/reading/";
  const retainedRoot = () =>
    expect(root).toHaveAttribute("data-folio-fixture-persisted", "category-history");

  const markNavigation = (phase: string) =>
    page.evaluate(value => {
      document.addEventListener(
        "astro:page-load",
        () => {
          document.documentElement.dataset.folioSearchFixtureArrival = value;
        },
        { once: true }
      );
    }, phase);

  const checkEntry = async (query: string, path: string, selected: Locator, cleared: Locator) => {
    await expect(page).toHaveURL(
      url => url.pathname === "/search/" && url.searchParams.get("q") === query
    );
    await retainedRoot();
    await expect(input).toHaveValue(query);
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveAttribute("href", path);
    await expect(selected).toBeVisible();
    await expect(selected).toHaveAttribute("aria-pressed", "true");
    await expect(cleared).toHaveAttribute("aria-pressed", "false");
  };

  const captureEntry = async (phase: string) => {
    await input.focus();
    await input.scrollIntoViewIfNeeded();
    const file = "F030-search-persisted-tree-" + testInfo.project.name + "-" + phase + ".png";
    await page.screenshot({ path: testInfo.outputPath(file), animations: "disabled" });
  };

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/");
  await expect(searchLink).toHaveAttribute("href", /\/search\/?$/);
  await root.evaluate(element => {
    element.setAttribute("data-folio-fixture-persisted", "category-history");
  });
  await expect(details).toBeVisible();
  if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) {
    await details.locator("summary").press("Enter");
  }
  for (const toggle of ancestors) {
    await toggle.press("Enter");
  }
  await leaf.press("Enter");
  await input.fill(firstQuery);
  await input.press("Enter");
  await checkEntry(firstQuery, nestedNote, leaf, reading);
  await captureEntry("first");

  await markNavigation("blank");
  await searchLink.click();
  await expect(html).toHaveAttribute("data-folio-search-fixture-arrival", "blank");
  await retainedRoot();
  await expect(page).toHaveURL(url => url.pathname === "/search/" && !url.searchParams.has("q"));
  await expect(input).toHaveValue("");
  await expect(leaf).toHaveAttribute("aria-pressed", "false");
  await expect(reading).toHaveAttribute("aria-pressed", "false");
  await expect(links).toHaveCount(0);

  await samples.press("Enter");
  await reading.press("Enter");
  await input.fill(secondQuery);
  await input.press("Enter");
  await ancestors[0].press("Enter");
  await expect(leaf).toBeHidden();
  await checkEntry(secondQuery, readingNote, reading, leaf);
  await captureEntry("second");

  await markNavigation("back");
  await page.goBack();
  await expect(html).toHaveAttribute("data-folio-search-fixture-arrival", "back");
  await checkEntry(firstQuery, nestedNote, leaf, reading);
  for (const toggle of ancestors) {
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
  await captureEntry("back");

  await markNavigation("forward");
  await page.goForward();
  await expect(html).toHaveAttribute("data-folio-search-fixture-arrival", "forward");
  await checkEntry(secondQuery, readingNote, reading, leaf);
  await captureEntry("forward");
  const receipt = { profile: testInfo.project.name, back: nestedNote, forward: readingNote };
  process.stdout.write("F030_PERSISTED_TREE_HISTORY " + JSON.stringify(receipt) + "\n");
});

test("F030 records initialization completing after leaving Search", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original provider fixture with pending initialization");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const calls = [];
        const release = "folio-fixture-release-detached-search-init";
        function mark(method, term) {
          const at = document.getElementById("folio-search-root") ? "search" : "home";
          calls.push({ method, at, ...(term === undefined ? {} : { term }) });
        }
        document.addEventListener("folio-fixture-sample-detached-search-init", () => {
          document.documentElement.dataset.folioFixtureDetachedCalls = JSON.stringify(calls);
        });
        export function createInstance() {
          return {
            async init() {
              mark("init");
              document.documentElement.dataset.folioFixtureDetachedWaiting = "true";
              await new Promise(resolve =>
                document.addEventListener(release, resolve, { once: true })
              );
            },
            async filters() {
              mark("filters");
              return { category: { workshop: 1 } };
            },
            async search(term) {
              mark("search", term);
              return { results: [{
                async data() {
                  return {
                    url: "/fixtures/detached-search/",
                    meta: { title: "Original resumed search result" },
                    excerpt: "Original synthetic record for the initialization check.",
                  };
                },
              }] };
            },
          };
        }
      `,
    })
  );
  const root = page.locator("#folio-search-root");
  const html = page.locator("html");
  const input = page.locator("#folio-search-input");
  const home = page.locator('.folio-swap-title a[href="/"]:visible').first();
  const result = page.locator("#folio-search-results .folio-search-result-title");
  const query = "Workshop measurements";
  const readCalls = () =>
    page.evaluate(() => {
      document.dispatchEvent(new Event("folio-fixture-sample-detached-search-init"));
      const trace = document.documentElement.dataset.folioFixtureDetachedCalls;
      if (!trace) throw new Error("Search provider trace was not attached");
      return JSON.parse(trace) as { method: string; at: string; term?: string }[];
    });
  const capture = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(
        "F030-search-init-departure-" + testInfo.project.name + "-" + phase + ".png"
      ),
      animations: "disabled",
    });

  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.goto("/search/?" + new URLSearchParams({ q: query }));
  await expect(html).toHaveAttribute("data-folio-fixture-detached-waiting", "true");
  await expect(input).toHaveValue(query);
  const initial = [{ method: "init", at: "search" }];
  expect(await readCalls()).toEqual(initial);
  await capture("waiting");

  await home.click();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.searchParams.has("q"));
  await expect(root).toHaveCount(0);
  await page.evaluate(async () => {
    document.dispatchEvent(new Event("folio-fixture-release-detached-search-init"));
    await new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
  const detached = await readCalls();
  await capture("departed");
  expect(detached).toEqual(initial);

  await page.goBack();
  await expect(page).toHaveURL(
    url => url.pathname === "/search/" && url.searchParams.get("q") === query
  );
  await expect(input).toHaveValue(query);
  await expect(result).toHaveText("Original resumed search result");
  await expect(root.locator("#folio-search-filter-panel")).toBeVisible();
  const returned = await readCalls();
  expect(returned).toEqual([
    ...detached,
    { method: "filters", at: "search" },
    { method: "search", at: "search", term: query },
  ]);
  await capture("returned");
  const receipt = { profile: testInfo.project.name, detached, returned };
  process.stdout.write("F030_INIT_DEPARTURE " + JSON.stringify(receipt) + "\n");
});

test("F030 keeps a deferred locale initialization on Search", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original single-locale fixture with a queued second locale");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        let starts = 0;
        document.addEventListener("folio-fixture-read-search-locales", () => {
          document.documentElement.dataset.folioFixtureLocaleStarts = String(starts);
        });
        export function createInstance() {
          const id = ++starts;
          return {
            async init() {
              if (id === 1) {
                document.documentElement.dataset.folioFixtureLocaleWaiting = "true";
                await new Promise(resolve => {
                  document.addEventListener("folio-fixture-release-search-locale", resolve, { once: true });
                });
                document.documentElement.dataset.folioFixtureLocaleReleased = "true";
              }
            },
            async destroy() {},
            async filters() { return {}; },
            async search() {
              return { results: [{
                async data() {
                  return {
                    url: "/",
                    meta: { title: "Original locale search result" },
                    excerpt: "This result belongs to the synthetic search fixture.",
                  };
                },
              }] };
            },
          };
        }
      `,
    })
  );
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const html = page.locator("html");
  const root = page.locator("#folio-search-root");
  const input = page.locator("#folio-search-input");
  const home = page.locator('.folio-swap-title a[href="/"]:visible').first();
  const query = "synthetic locale query";
  const secondLocale = "fr";
  const snapshot = () =>
    page.evaluate(() => {
      document.dispatchEvent(new Event("folio-fixture-read-search-locales"));
      return {
        lang: document.documentElement.lang,
        starts: Number(document.documentElement.dataset.folioFixtureLocaleStarts),
        query: new URLSearchParams(location.search).get("q"),
      };
    });
  const screenshot = (phase: string) =>
    page.screenshot({
      path: testInfo.outputPath(`F030-search-locale-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });

  await expect(html).toHaveAttribute("data-folio-fixture-locale-waiting", "true");
  const initial = await snapshot();
  expect(initial).toEqual({ lang: "en", starts: 1, query: null });

  // The original site fixture has one locale. Change only the Search input to
  // Pagefind, so the second locale enters the real initialization queue.
  await root.evaluate((element, lang) => element.setAttribute("data-lang", lang), secondLocale);
  await input.fill(query);
  await input.press("Enter");
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const queued = await snapshot();
  expect(queued).toEqual({ lang: initial.lang, starts: 1, query });
  await screenshot("queued");

  await home.click();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.searchParams.has("q"));
  await expect(root).toHaveCount(0);
  expect(await snapshot()).toEqual(initial);
  await page.evaluate(async () => {
    document.dispatchEvent(new Event("folio-fixture-release-search-locale"));
    await new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
  await expect(html).toHaveAttribute("data-folio-fixture-locale-released", "true");
  await expect.poll(async () => (await snapshot()).starts).toBe(1);
  const landed = await snapshot();
  await screenshot("landed");

  await page.goBack();
  await expect(input).toHaveValue(query);
  await expect(page.getByRole("link", { name: "Original locale search result" })).toBeVisible();
  const returned = await snapshot();
  await screenshot("back");

  const receipt = { profile: testInfo.project.name, queued, landed, returned };
  process.stdout.write(`F030_SEARCH_LOCALE ${JSON.stringify(receipt)}\n`);
  expect(landed).toEqual(initial);
  expect(returned).toEqual({ ...initial, query });
});

test("F030 keeps browser history state when a query changes", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "Original search fixture with browser history state");
  await page.route("**/pagefind/pagefind.js", route =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export function createInstance() {
          return {
            async init() {},
            async filters() { return {}; },
            async search() {
              return {
                results: [{
                  async data() {
                    return {
                      url: "/",
                      meta: { title: "Original history result" },
                      excerpt: "An original result linking to the fixture homepage.",
                    };
                  },
                }],
              };
            },
          };
        }
      `,
    })
  );

  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));

  const markEntry = (label: string) =>
    page.evaluate(value => {
      history.replaceState({ ...history.state, folioFixtureEntry: value }, "", location.href);
    }, label);
  const entry = () => page.evaluate(() => history.state?.folioFixtureEntry ?? null);
  const input = page.locator("#folio-search-input");
  const originalResult = page.getByRole("link", { name: "Original history result" });
  const captureHistory = async (phase: string) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Search fixture viewport is unavailable");
    await page.screenshot({
      path: testInfo.outputPath(`F030-search-history-${testInfo.project.name}-${phase}.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: Math.min(620, viewport.height) },
      animations: "disabled",
    });
  };

  const query = "history state fixture";
  await markEntry("submit-entry");
  await input.fill(query);
  await input.press("Enter");
  await expect(originalResult).toBeVisible();
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
  const submittedEntry = await entry();
  await captureHistory("submitted");

  await markEntry("clear-entry");
  await input.press("Escape");
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(originalResult).toHaveCount(0);
  await expect(page).toHaveURL(url => !url.searchParams.has("q"));
  const clearedEntry = await entry();
  await captureHistory("cleared");

  await markEntry("return-entry");
  await input.fill(query);
  await input.press("Enter");
  await expect(originalResult).toBeVisible();
  await originalResult.click();
  await expect(page).toHaveURL(url => url.pathname === "/");
  await page.goBack();
  await expect(page).toHaveURL(
    url => url.pathname === "/search/" && url.searchParams.get("q") === query
  );
  let returnedSearch = false;
  try {
    await input.waitFor({ state: "visible", timeout: 5000 });
    returnedSearch = true;
  } catch {
    // Capture the rendered page before asserting that Back restored Search.
  }
  const returnedEntry = await entry();
  await captureHistory("returned");

  const receipt = JSON.stringify({
    profile: testInfo.project.name,
    submittedEntry,
    clearedEntry,
    returnedEntry,
    returnedSearch,
  });
  process.stdout.write(`F030_SEARCH_HISTORY ${receipt}\n`);
  expect({ submittedEntry, clearedEntry, returnedEntry, returnedSearch }).toEqual({
    submittedEntry: "submit-entry",
    clearedEntry: "clear-entry",
    returnedEntry: "return-entry",
    returnedSearch: true,
  });
  await expect(input).toHaveValue(query);
  await expect(originalResult).toBeVisible();
});

test("F011 statistics and unavailable update dates survive palette choice and refresh", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await expect(page.locator("[data-folio-home-state]")).toHaveAttribute(
    "data-folio-home-state",
    state
  );
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
  await expect(page.locator("[data-folio-update-state]")).toHaveText("Dates unavailable");
  if (state === "available") {
    await expect(page.locator("[data-folio-snapshot-version]")).toHaveAttribute(
      "data-folio-snapshot-version",
      "original-home-v1"
    );
    await expect(
      page.getByText("Questions not yet registered remain unknown.", { exact: false })
    ).toBeVisible();
  }
  await expect(page.locator("main time")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await capture(page, testInfo, "F011.stats", mode);
  await page.reload();
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  const updates = page.getByRole("region", { name: "Recent updates", exact: true });
  const archiveLink = updates.getByRole("link", { name: "Browse the site archive", exact: true });
  await expect(updates.locator("[data-folio-update-state]")).toHaveText("Dates unavailable");
  await expect(archiveLink).toHaveAttribute("href", "/archives/");
  const updateDetail = async (target: Locator, phase: string) => {
    await target.screenshot({
      path: testInfo.outputPath(`F011-update-${testInfo.project.name}-${phase}.png`),
      animations: "disabled",
    });
  };
  await expect(archiveLink).not.toBeFocused();
  await updates.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F011.updates", `${mode}-after-refresh`, { fullPage: false });
  await updateDetail(updates, "panel");

  const tabs = await tabTo(page, archiveLink);
  await expect(archiveLink).toBeFocused();
  await expect(archiveLink).toBeInViewport({ ratio: 1 });
  const focus = await archiveLink.evaluate(link => {
    const style = getComputedStyle(link);
    return {
      visible: link.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(focus.visible).toBe(true);
  expect(focus.outlineStyle).not.toBe("none");
  expect(focus.outlineWidth).toBeGreaterThan(0);
  await capture(page, testInfo, "F011.updates", `${mode}-archive-focused`, { fullPage: false });
  const focusClip = await archiveLink.evaluate(link => {
    const box = link.getBoundingClientRect();
    // Leave a gutter around the browser's actual outline.
    const margin = 8;
    const x = Math.floor(box.left - margin);
    const y = Math.floor(box.top - margin);
    return {
      x,
      y,
      width: Math.ceil(box.right + margin) - x,
      height: Math.ceil(box.bottom + margin) - y,
    };
  });
  const viewport = page.viewportSize();
  if (!viewport) throw Error("A fixed viewport is required for focus capture");
  expect(focusClip.x).toBeGreaterThanOrEqual(0);
  expect(focusClip.y).toBeGreaterThanOrEqual(0);
  expect(focusClip.x + focusClip.width).toBeLessThanOrEqual(viewport.width);
  expect(focusClip.y + focusClip.height).toBeLessThanOrEqual(viewport.height);
  await page.screenshot({
    path: testInfo.outputPath(`F011-update-${testInfo.project.name}-focused.png`),
    clip: focusClip,
    animations: "disabled",
  });

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/archives/");
  const archiveHeading = page.locator(".folio-archives-shell h1");
  await expect(archiveHeading).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await capture(page, testInfo, "F011.updates", `${mode}-archive-open`, { fullPage: false });
  await updateDetail(archiveHeading, "archive");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.search && !url.hash);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
  await expect(updates.locator("[data-folio-update-state]")).toHaveText("Dates unavailable");
  await expect(updates.locator("time")).toHaveCount(0);
  const returnFocus = await archiveLink.evaluate(link => {
    if (link === document.activeElement) return "link";
    return document.activeElement === document.body ? "body" : "other";
  });
  await updates.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F011.updates", `${mode}-archive-returned`, { fullPage: false });
  await updateDetail(updates, "returned");
  await writeFile(
    testInfo.outputPath(`F011-update-${testInfo.project.name}-keyboard.json`),
    JSON.stringify({ tabs, focus, returnFocus, theme: palette(testInfo), mode }) + "\n"
  );
});

test("F011 original sample entry is real and is not labelled imported content", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  const entry = page.locator("[data-folio-home-reading]");
  await entry.scrollIntoViewIfNeeded();
  await expect(
    page.getByText("This sample is separate from your imported archive.", { exact: false })
  ).toBeVisible();
  await capture(page, testInfo, "F011.entry", `${mode}-before-click`, { fullPage: false });
  await entry.click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Reading sample" })).toBeVisible();
  await capture(page, testInfo, "F011.entry", `${mode}-reading`, { fullPage: false });
  await page.goBack();
  await expect(page.locator("[data-folio-home-state]")).toHaveAttribute(
    "data-folio-home-state",
    state
  );
});

test("F011 real category navigation preserves child, overlap, empty and unclassified counts", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  const overview = page.locator("#folio-home-categories-heading");
  // Align the feature heading, even when only its last line was already inside
  // the viewport. A viewport capture must show the category cards themselves.
  await overview.evaluate(node => node.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(overview).toBeInViewport();
  if (mode === "categories-only") {
    const hero = page.locator(".folio-home-intro");
    const ready = hero.getByRole("heading", { level: 1, name: "Your categories are ready" });
    await expect(ready).toBeVisible();
    const status = hero.getByText("No documents have been registered", { exact: false });
    await expect(status).toBeVisible();
    await expect(hero.locator("[data-folio-total]")).toHaveText(values);
    await expect(hero.locator("[data-folio-snapshot-version]")).toHaveAttribute(
      "data-folio-snapshot-version",
      "original-home-v1"
    );
    const details = async (target: Locator, phase: string) => {
      await target.screenshot({
        path: testInfo.outputPath(`F011-categories-only-${testInfo.project.name}-${phase}.png`),
        animations: "disabled",
      });
    };
    await details(hero, "hero");

    const rootLink = page.locator('[data-folio-root-category="cat-original"]');
    const original = page.locator('[data-folio-category="cat-original"]');
    const addition = page.locator('[data-folio-category="cat-addition"]');
    await expect(page.locator("[data-folio-root-category]")).toHaveCount(1);
    await expect(page.locator("[data-folio-category]")).toHaveCount(2);
    await expect(page.locator("[data-folio-unclassified-entry]")).toHaveCount(0);
    await expect(rootLink.locator("[data-folio-root-total]")).toHaveText(["0", "0", "0"]);
    await details(rootLink, "card");
    await rootLink.click();
    await expect(page).toHaveURL(/#folio-home-cat-original$/);
    await expect(original).toBeFocused();
    await expect(original.locator("[data-folio-empty-category]")).toBeVisible();
    await expect(original.locator("[data-folio-subtree-total]")).toHaveText(["0", "0", "0"]);
    await details(original, "detail");
    await original.locator('[data-folio-child-category="cat-addition"]').click();
    await expect(page).toHaveURL(/#folio-home-cat-addition$/);
    await expect(addition).toBeFocused();
    await expect(addition.locator("[data-folio-empty-category]")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#folio-home-cat-original$/);
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === "/" && !url.hash);
    await expect(hero.locator("[data-folio-total]")).toHaveText(values);
    await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
    return;
  }
  if (mode !== "available") {
    await expect(page.locator("[data-folio-root-category]")).toHaveCount(0);
    await expect(page.locator("[data-folio-category]")).toHaveCount(0);
    await expect(page.locator("[data-folio-unclassified-entry]")).toHaveCount(0);
    await expect(page.locator("[data-folio-category-state]")).toHaveAttribute(
      "data-folio-category-state",
      mode === "empty" ? "empty" : "unavailable"
    );
    await expect(page.locator("[data-folio-category-state]")).toBeInViewport({ ratio: 1 });
    await capture(page, testInfo, "F011.categories", `${mode}-no-category-records`, {
      fullPage: false,
    });
    return;
  }

  const original = page.locator('[data-folio-category="cat-original"]');
  const addition = page.locator('[data-folio-category="cat-addition"]');
  const practice = page.locator('[data-folio-category="cat-practice"]');
  const empty = page.locator('[data-folio-category="cat-empty"]');
  const rootLink = page.locator('[data-folio-root-category="cat-original"]');
  await expect(rootLink).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-folio-root-category]")).toHaveCount(2);
  await expect(page.locator("[data-folio-category]")).toHaveCount(5);
  await expect(rootLink.locator("[data-folio-root-total]")).toHaveText(["2", "3", "1"]);
  await expect(
    page.locator('[data-folio-root-category="cat-tools"] [data-folio-root-total]')
  ).toHaveText(["1", "2", "1"]);
  await expect(page.locator("[data-folio-unclassified-entry] [data-folio-root-total]")).toHaveText([
    "4",
    "0",
    "0",
  ]);
  // Two root groups overlap in doc-lesson. Do not sum their counts into a fake
  // global total: this original fixture has six, not seven, documents.
  await expect(page.locator('[data-folio-total="documents"]')).toHaveText("6");
  expect(
    await page.locator(".folio-home-categories a").evaluateAll(links =>
      links.every(link => {
        const href = link.getAttribute("href");
        return href?.startsWith("#folio-home-") && document.getElementById(href.slice(1)) !== null;
      })
    )
  ).toBe(true);
  await capture(page, testInfo, "F011.categories", "available-overview", { fullPage: false });

  // Use native keyboard activation and real fragment/focus movement; no
  // fabricated category route or client-side rewrite of current is involved.
  await rootLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#folio-home-cat-original$/);
  await expect(original).toBeFocused();
  await expect(original.locator("[data-folio-subtree-total]")).toHaveText(["2", "3", "1"]);
  await expect(original.locator("[data-folio-direct-total]")).toHaveText(["1", "2", "1"]);
  await capture(page, testInfo, "F011.categories", "available-root", { fullPage: false });

  await original.locator('[data-folio-child-category="cat-addition"]').click();
  await expect(page).toHaveURL(/#folio-home-cat-addition$/);
  await expect(addition).toBeFocused();
  await expect(addition.locator("[data-folio-subtree-total]")).toHaveText(["2", "3", "1"]);
  await expect(addition.locator("[data-folio-direct-total]")).toHaveText(["1", "2", "1"]);
  await addition.locator('[data-folio-child-category="cat-practice"]').click();
  await expect(page).toHaveURL(/#folio-home-cat-practice$/);
  await expect(practice).toBeFocused();
  await expect(practice.locator("[data-folio-subtree-total]")).toHaveText(["1", "1", "1"]);
  await capture(page, testInfo, "F011.categories", "available-child", { fullPage: false });
  await practice.getByRole("link", { name: "Parent: Addition", exact: true }).click();
  await addition.getByRole("link", { name: "Parent: Original", exact: true }).click();
  await original.locator('[data-folio-child-category="cat-empty"]').click();
  await expect(page).toHaveURL(/#folio-home-cat-empty$/);
  await expect(empty).toBeFocused();
  await expect(empty.locator("[data-folio-subtree-total]")).toHaveText(["0", "0", "0"]);
  await expect(empty.locator("[data-folio-empty-category]")).toBeVisible();
  await capture(page, testInfo, "F011.categories", "available-empty-category", { fullPage: false });

  await empty.getByRole("link", { name: "Back to category groups", exact: true }).click();
  await expect(overview).toBeFocused();
  await page.locator("[data-folio-unclassified-entry]").click();
  await expect(page).toHaveURL(/#folio-home-unclassified$/);
  await expect(page.locator("[data-folio-unclassified]")).toBeFocused();
  await expect(page.locator("[data-folio-unclassified-total]")).toHaveText(["4", "0", "0"]);
  await capture(page, testInfo, "F011.categories", "available-unclassified", { fullPage: false });
  await page.goBack();
  await expect(page).toHaveURL(/#folio-home-categories-heading$/);
  await expect(rootLink).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
});

test("F011 category cards retain sequential keyboard focus and open their detail", async ({
  page,
}, testInfo) => {
  test.skip(mode !== "available" && mode !== "categories-only", "An original category is required");
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));

  const card = page.locator('[data-folio-root-category="cat-original"]');
  const detail = page.locator('[data-folio-category="cat-original"]');
  const file = (phase: string) =>
    testInfo.outputPath(`F011-category-keys-${testInfo.project.name}-${phase}.png`);
  const captureCard = async (phase: string) => {
    const clip = await card.evaluate(link => {
      const box = link.getBoundingClientRect();
      const margin = 8;
      const x = Math.floor(box.left - margin);
      const y = Math.floor(box.top - margin);
      return {
        x,
        y,
        width: Math.ceil(box.right + margin) - x,
        height: Math.ceil(box.bottom + margin) - y,
      };
    });
    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Fixed viewports are required for category focus captures");
    const x = Math.max(clip.x, 0);
    const y = Math.max(clip.y, 0);
    const width = Math.min(clip.x + clip.width, viewport.width) - x;
    const height = Math.min(clip.y + clip.height, viewport.height) - y;
    if ((width < clip.width || height < clip.height) && width > 0 && height > 0) {
      await page.screenshot({
        path: file(`clipped-${phase}`),
        clip: { x, y, width, height },
        animations: "disabled",
      });
    }
    expect(clip.x).toBeGreaterThanOrEqual(0);
    expect(clip.y).toBeGreaterThanOrEqual(0);
    expect(clip.x + clip.width).toBeLessThanOrEqual(viewport.width);
    expect(clip.y + clip.height).toBeLessThanOrEqual(viewport.height);
    await page.screenshot({ path: file(phase), clip, animations: "disabled" });
  };

  const expected = mode === "available" ? ["2", "3", "1"] : ["0", "0", "0"];
  await expect(card.locator("[data-folio-root-total]")).toHaveText(expected);
  await card.evaluate(link => link.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(card).not.toBeFocused();
  await captureCard("before");

  const tabs = await tabTo(page, card);
  await expect(card).toBeFocused();
  const focus = await card.evaluate(link => {
    const style = getComputedStyle(link);
    return {
      visible: link.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(focus.visible).toBe(true);
  expect(focus.outlineStyle).not.toBe("none");
  expect(focus.outlineWidth).toBeGreaterThan(0);
  await captureCard("focused");

  await page.keyboard.press("Tab");
  await expect(card).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(card).toBeFocused();
  await captureCard("refocused");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#folio-home-cat-original$/);
  await expect(detail).toBeFocused();
  await expect(detail.locator("[data-folio-subtree-total]")).toHaveText(expected);
  await detail.screenshot({ path: file("destination"), animations: "disabled" });

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.hash);
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(page.locator("[data-folio-total]")).toHaveText(values);
  const returnFocus = await card.evaluate(link => {
    if (link === document.activeElement) return "link";
    return document.activeElement === document.body ? "body" : "other";
  });
  await writeFile(
    testInfo.outputPath(`F011-category-keys-${testInfo.project.name}-keyboard.json`),
    JSON.stringify({ tabs, focus, returnFocus, theme: palette(testInfo), mode }) + "\n"
  );
});

test("F011 integrated homepage hero and real activity destinations", async ({ page }, testInfo) => {
  test.skip(mode !== "available", "One representative populated synthetic homepage mode");
  await page.goto("/");
  await choosePalette(page, palette(testInfo));
  const hero = page.locator(".folio-home-hero");
  await expect(hero).toBeVisible();
  await expect(
    hero.getByRole("heading", { level: 1, name: "A clear view of your study library", exact: true })
  ).toBeVisible();
  await expect(hero.locator("[data-folio-total]")).toHaveCount(4);
  const geometry = await hero.evaluate(node => {
    const introNode = node.querySelector(".folio-home-intro");
    const panelNode = node.querySelector(".folio-home-illustration");
    if (!introNode || !panelNode) throw new Error("Missing integrated hero regions");
    const intro = introNode.getBoundingClientRect();
    const panel = panelNode.getBoundingClientRect();
    return {
      introRight: intro.right,
      introBottom: intro.bottom,
      panelLeft: panel.left,
      panelTop: panel.top,
      width: innerWidth,
    };
  });
  if (geometry.width > 768) expect(geometry.panelLeft).toBeGreaterThanOrEqual(geometry.introRight);
  else expect(geometry.panelTop).toBeGreaterThanOrEqual(geometry.introBottom);
  const activityLinks = page.locator("[data-folio-home-feature]");
  await expect(activityLinks).toHaveCount(4);
  if (geometry.width >= 1280) {
    // The first pair of actual activity destinations must be visible before
    // scrolling a representative desktop homepage, not moved for the screenshot.
    await expect(activityLinks.nth(0)).toBeInViewport({ ratio: 0.5 });
    await expect(activityLinks.nth(1)).toBeInViewport({ ratio: 0.5 });
  }
  await capture(page, testInfo, "F011.integrated-hero", "populated-home", { fullPage: false });
  expect(
    await activityLinks.evaluateAll(links => links.map(link => link.getAttribute("href")))
  ).toEqual(["/fixtures/reading/", "/categories/", "/search/", "/archives/"]);
  await page.locator("#folio-home-features-heading").scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F011.integrated-hero", "activities", { fullPage: false });
  await page.locator('[data-folio-home-feature="categories"]').click();
  await expect(page).toHaveURL(/\/categories\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Categories" })).toBeVisible();
  await page.goBack();
  await expect(hero).toBeVisible();
});

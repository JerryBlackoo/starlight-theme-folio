import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import { measureSearchRetryLayout } from "./search-retry-layout.mjs";

const index = new URL("https://bu.cnies.org/tags/");
const home = new URL("/", index);
const searchPagePaths = ["/search", "/search/"];
const archive = new URL("/archives/", index);
const archiveAlias = new URL(archive.pathname.slice(0, -1), index);
const posts = new URL("/posts/", index);
const categoriesHome = new URL("/categories/", index);
const categoriesHomeAlias = new URL(categoriesHome.pathname.slice(0, -1), index);
const graduate = new URL("/categories/graduate-entrance/", index);
const graduateAlias = new URL(graduate.href.slice(0, -1));
const computerCategory = new URL("408/", graduate);
const disclosedArticlePath = "/posts/graduate-entrance/408/2027-sprint/408-one-page-summary/";
const disclosedArticle = new URL(disclosedArticlePath, index);
const disclosedArticleAlias = new URL(disclosedArticle.href.slice(0, -1));
const allowedDisclosedArticle = [disclosedArticle.href, disclosedArticleAlias.href];
const mindmapCategory = new URL("mindmap/", computerCategory);
const mindmapCategoryAlias = new URL(mindmapCategory.href.slice(0, -1));
const allowedMindmapParents = [mindmapCategory.href, mindmapCategoryAlias.href];
const organizationCategory = new URL("computer-organization/", mindmapCategory);
const archiveDark = process.argv[2] === "archives-dark";
const archiveUndated = process.argv[2] === "archives-undated";
const observeArchives = process.argv[2] === "archives" || archiveDark || archiveUndated;
const observePosts = process.argv[2] === "posts";
const observeHomeArchive = process.argv[2] === "home-updates-archive";
const homeUpdatesKeyboard = process.argv[2] === "home-updates-jump";
const homeCardsKeyboard = process.argv[2] === "home-category-cards-keyboard";
const observeHomeCards = process.argv[2] === "home-category-cards" || homeCardsKeyboard;
const homeNavigation = process.argv[2] === "home-navigation";
const searchShortcut = process.argv[2] === "search-shortcut";
const searchHistory = process.argv[2] === "search-history";
const searchDeparture = process.argv[2] === "search-departure";
const searchBlankEntry = process.argv[2] === "search-blank-entry";
const searchCategoryTree = process.argv[2] === "search-category-tree";
const searchExcerpt = process.argv[2] === "search-excerpt";
const searchHistoryQuery = "线性代数";
const searchDepartureDraft = "红黑树";
const searchIme = process.argv[2] === "search-ime";
const searchImeDraft = "xianxingdaishu";
const searchRetryBlank = process.argv[2] === "search-retry-blank";
const searchRetry = process.argv[2] === "search-retry" || searchRetryBlank;
const searchRetryQuery = "fixture recovery query";
const searchRetryTitle = "Recovered reference fixture result";
const publicSearchInput = 'input:is([type="search"], [name="q"])';
const searchOrder = process.argv[2] === "search-order";
const searchOrderQueries = ["红黑树", searchHistoryQuery];
const categorySearchQuery = "2026 真题";
const searchTopicPaginationFinal = process.argv[2] === "search-pagination-final";
const searchTopicQueries = ["红黑树", "银行家算法", "死锁检测"];
const searchCategoryPaginationDirect =
  process.argv[2] === "search-pagination-category-query-direct";
const searchCategoryPaginationFinal =
  process.argv[2] === "search-pagination-category-query-terminal" || searchCategoryPaginationDirect;
const searchPaginationBack = process.argv[2] === "search-pagination-category-query-back";
const searchCategoryPagination =
  process.argv[2] === "search-pagination-category-query" ||
  searchCategoryPaginationFinal ||
  searchPaginationBack;
const categorySearchWitnesses = {
  math: "/posts/graduate-entrance/math/real/2026-math1",
  computer: "/posts/graduate-entrance/408/codes/408-true-questions",
};
const allowedSearchQueries = new Set([
  ...(searchHistory || searchDeparture || searchIme || searchExcerpt ? [searchHistoryQuery] : []),
  ...(searchCategoryTree || searchCategoryPagination ? [categorySearchQuery] : []),
  ...(searchTopicPaginationFinal ? searchTopicQueries : []),
  ...(searchBlankEntry ? [searchHistoryQuery, ""] : []),
  ...(searchDeparture ? [searchDepartureDraft] : []),
  ...(searchIme ? [searchImeDraft] : []),
  ...(searchOrder ? searchOrderQueries : []),
  ...(searchRetry ? [searchRetryQuery] : []),
]);
const searchPaginationFinal = searchTopicPaginationFinal || searchCategoryPaginationFinal;
const searchPaginationKeyboard =
  process.argv[2] === "search-pagination-keyboard" ||
  searchPaginationFinal ||
  searchCategoryPagination;
const searchPagination = process.argv[2] === "search-pagination" || searchPaginationKeyboard;
const observeSearch =
  searchShortcut ||
  searchPagination ||
  searchHistory ||
  searchDeparture ||
  searchBlankEntry ||
  searchCategoryTree ||
  searchExcerpt ||
  searchIme ||
  searchOrder ||
  searchRetry;
const observeHome =
  homeNavigation || observeHomeArchive || observeHomeCards || homeUpdatesKeyboard || observeSearch;
const categoryMastheadDark = process.argv[2] === "category-masthead-dark";
const categoryDark = process.argv[2] === "category-dark" || categoryMastheadDark;
const deepDark = process.argv[2] === "category-deep-dark";
const observeCategoryDeep = process.argv[2] === "category-deep" || deepDark;
const categoryMasthead = process.argv[2] === "category-masthead" || categoryMastheadDark;
const categoryArticleTab = process.argv[2] === "category-article-tab" || categoryMasthead;
const categoryArticle = process.argv[2] === "category-article" || categoryArticleTab;
const observeCategory = process.argv[2] === "category" || categoryDark || categoryArticle;
const detail = new URL("线性代数/", index);
const article = new URL(
  "/posts/graduate-entrance/math/2027-quick-review/06-linear-algebra/",
  index
);
const articleAlias = new URL(article.href.slice(0, -1));
const allowedArticles = [article.href, articleAlias.href];
const detailAlias = new URL(detail.href.slice(0, -1));
const indexAlias = new URL(index.href.slice(0, -1));
const allowedDetails = [detail.href, detailAlias.href];
const alternate = new URL("高等数学/", index);
const alternateAlias = new URL(alternate.href.slice(0, -1));
const allowedAlternates = [alternate.href, alternateAlias.href];
const knownTagDetails = [...allowedDetails, ...allowedAlternates];
const allowedIndexes = [index.href, indexAlias.href];
const canonicalDestinations = new Map([
  [detailAlias.href, detail.href],
  [alternateAlias.href, alternate.href],
  [indexAlias.href, index.href],
  [categoriesHomeAlias.href, categoriesHome.href],
  [archiveAlias.href, archive.href],
  ...(observeSearch ? [[new URL("/search", home).href, new URL("/search/", home).href]] : []),
  [articleAlias.href, article.href],
  [graduateAlias.href, graduate.href],
  [mindmapCategoryAlias.href, mindmapCategory.href],
  [disclosedArticleAlias.href, disclosedArticle.href],
]);
const tagDocumentPaths = [
  home.pathname,
  index.pathname,
  indexAlias.pathname,
  detail.pathname,
  detailAlias.pathname,
  alternate.pathname,
  alternateAlias.pathname,
  article.pathname,
  articleAlias.pathname,
];
const categoryDocumentPaths = [computerCategory.pathname];
if (categoryArticle) {
  categoryDocumentPaths.push(disclosedArticle.pathname, disclosedArticleAlias.pathname);
}
if (categoryMasthead) categoryDocumentPaths.push(home.pathname);
const documentPaths = new Set(
  [
    observeCategory ? categoryDocumentPaths : null,
    observeCategoryDeep
      ? [mindmapCategory.pathname, mindmapCategoryAlias.pathname, organizationCategory.pathname]
      : null,
    observePosts ? [posts.pathname, graduate.pathname, graduateAlias.pathname] : null,
    searchHistory || searchDeparture
      ? [home.pathname, ...searchPagePaths, article.pathname, articleAlias.pathname]
      : null,
    searchPaginationBack
      ? [home.pathname, ...searchPagePaths, archive.pathname, archiveAlias.pathname]
      : null,
    observeSearch ? [home.pathname, ...searchPagePaths] : null,
    homeUpdatesKeyboard ? [home.pathname] : null,
    observeHomeArchive ? [home.pathname, archive.pathname, archiveAlias.pathname] : null,
    observeHomeCards ? [home.pathname, graduate.pathname, graduateAlias.pathname] : null,
    observeHome ? [home.pathname, categoriesHome.pathname, categoriesHomeAlias.pathname] : null,
    observeArchives ? [archive.pathname, article.pathname, articleAlias.pathname] : null,
  ].find(Boolean) ?? tagDocumentPaths
);
const tagLinks = "main a[href]:not([download])";
const viewport = { width: 390, height: 844 };

async function capture(page, phase, selectedUrls = allowedDetails) {
  const measurements = await page.evaluate(
    ({ indexPath, detailUrls, selectedUrls }) => {
      const main = document.querySelector("main");
      const indexPage = location.pathname === indexPath;
      const detailPage = detailUrls.includes(location.href);
      const links =
        indexPage || detailPage ? Array.from(main?.querySelectorAll("a[href]") ?? []) : [];
      const paths = links
        .filter(anchor => anchor.origin === location.origin)
        .map(anchor => anchor.pathname);
      const selected = links.find(anchor => selectedUrls.includes(anchor.href));
      const detailHeading = detailPage ? main?.querySelector("h1") : null;
      const label = indexPage ? selected?.textContent : detailHeading?.parentElement?.textContent;
      const badge = indexPage ? label?.match(/(\d+)\s*(?:篇)?\s*$/) : label?.match(/(\d+)\s*篇/);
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
        articleLinks: detailPage ? countPaths("/posts/") : null,
        declaredCount: badge ? Number(badge[1]) : null,
        selectedTagFocused: Boolean(selected && selected === document.activeElement),
        selectedTagFocusVisible: Boolean(
          selected && selected === document.activeElement && selected.matches(":focus-visible")
        ),
      };
    },
    { indexPath: index.pathname, detailUrls: knownTagDetails, selectedUrls }
  );
  const png = await page.screenshot({ animations: "disabled", timeout: 8000 });
  const current = new URL(page.url());
  const route =
    current.origin === index.origin && documentPaths.has(current.pathname)
      ? current.pathname
      : null;
  return {
    phase,
    route,
    ...measurements,
    frame: {
      width: png.readUInt32BE(16),
      height: png.readUInt32BE(20),
      sha256: createHash("sha256").update(png).digest("hex"),
    },
  };
}

function publicSearchOrderModule(originalUrl) {
  return `
    import * as original from ${JSON.stringify(originalUrl)};
    export * from ${JSON.stringify(originalUrl)};
    const terms = ${JSON.stringify(searchOrderQueries)};
    const trace = { instanceCalls: 0, calls: [], started: [], ready: [], finished: [] };
    const released = new Set();
    const pending = new Map();
    const publish = () => {
      document.documentElement.dataset.referenceSearchOrder = JSON.stringify(trace);
    };
    publish();
    document.addEventListener("folio-reference-release-query", event => {
      if (event.detail !== 0 && event.detail !== 1) return;
      released.add(event.detail);
      for (const resume of pending.get(event.detail) ?? []) resume();
      pending.delete(event.detail);
    });
    async function heldSearch(method, search, term, args) {
      const index = terms.indexOf(term);
      if (trace.calls.length < 8) {
        trace.calls.push({ method, query: index < 0 ? "other" : index });
        publish();
      }
      if (index < 0 || trace.started.length >= 6) return search(term, ...args);
      trace.started.push(index);
      publish();
      const result = await search(term, ...args);
      if (!Array.isArray(result?.results)) return result;
      trace.ready.push(index);
      publish();
      if (!released.has(index)) {
        await new Promise(resolve => {
          const list = pending.get(index) ?? [];
          list.push(resolve);
          pending.set(index, list);
        });
      }
      trace.finished.push(index);
      publish();
      return result;
    }
    export function createInstance(...args) {
      trace.instanceCalls++;
      publish();
      const instance = original.createInstance(...args);
      return new Proxy(instance, {
        get(target, key) {
          const value = Reflect.get(target, key, target);
          if (typeof value !== "function") return value;
          const method = value.bind(target);
          if (key === "search" || key === "debouncedSearch") {
            return (term, ...args) => heldSearch(key, method, term, args);
          }
          return method;
        },
      });
    }
    export function search(term, ...args) {
      return heldSearch("search", original.search, term, args);
    }
    export function debouncedSearch(term, ...args) {
      return heldSearch("debouncedSearch", original.debouncedSearch, term, args);
    }
  `;
}

function publicSearchRetryModule() {
  return `
    const blank = ${JSON.stringify(searchRetryBlank)};
    const term = ${JSON.stringify(searchRetryQuery)};
    const title = ${JSON.stringify(searchRetryTitle)};
    const trace = { initializations: [], failures: [], filterReads: [], searches: [], manualRetryIds: [] };
    let instanceCount = 0;
    let manualRetry = false;
    let failureReleased = blank && globalThis.folioReferenceBlankFailureReleased === true;
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    if (failureReleased) release();
    document.addEventListener("folio-reference-release-init-failure", () => {
      failureReleased = true;
      release();
    }, { once: true });
    document.addEventListener("keydown", event => {
      if (failureReleased && event.isTrusted && event.key === "Enter" &&
          (!blank || globalThis.folioReferenceBlankRetryEligible === true) &&
          event.target?.matches?.(${JSON.stringify(publicSearchInput)}) &&
          event.target.closest("main")) {
        manualRetry = true;
      }
    }, true);
    const emit = () => {
      document.documentElement.dataset.folioReferenceSearchRetry = JSON.stringify(trace);
    };
    export function createInstance() {
      const id = ++instanceCount;
      return {
        async init() {
          trace.initializations.push(id);
          emit();
          if (manualRetry) {
            trace.manualRetryIds.push(id);
            emit();
            return;
          }
          await gate;
          trace.failures.push(id);
          emit();
          throw new Error("Synthetic initialization failure");
        },
        async filters() {
          trace.filterReads.push(id);
          emit();
          return { kind: { "fixture-note": 1 } };
        },
        async search(value) {
          trace.searches.push({ id, sameQuery: value === term });
          emit();
          if (value !== term) return { results: [] };
          return { results: [{ async data() {
            return { url: "/search/#fixture-recovery", meta: { title }, excerpt: "Synthetic example." };
          } }] };
        },
      };
    }
  `;
}

async function routeReadOnly(context, documentReceipts, homeRequests, searchOrderAssets) {
  await context.routeWebSocket("**/*", socket => socket.close());
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const kind = request.resourceType();
    const homePhase = homeRequests?.phase;
    const allowedSearchQuery =
      searchPagePaths.includes(url.pathname) &&
      url.searchParams.size === 1 &&
      allowedSearchQueries.has(url.searchParams.get("q"));
    const allowedDocument =
      kind !== "document" ||
      (documentPaths.has(url.pathname) && (!url.search || allowedSearchQuery));
    if (
      request.method() !== "GET" ||
      url.origin !== index.origin ||
      url.username ||
      url.password ||
      kind === "media" ||
      !allowedDocument
    ) {
      return route.abort("blockedbyclient");
    }

    if (searchRetry && url.pathname.includes("/pagefind/")) {
      if (kind !== "script" || !url.pathname.endsWith("/pagefind/pagefind.js") || url.search) {
        return route.abort("blockedbyclient");
      }
      return route.fulfill({
        contentType: "text/javascript; charset=utf-8",
        body: publicSearchRetryModule(),
      });
    }

    const isOrderModule = searchOrderAssets && url.pathname.endsWith("/pagefind/pagefind.js");
    const originalVariant =
      isOrderModule && url.searchParams.get("folio-observation-source") === "1";
    const orderAsset =
      isOrderModule && searchOrderAssets.length < 8
        ? { type: kind, hasQuery: Boolean(url.search), originalVariant, status: null }
        : null;
    if (orderAsset) searchOrderAssets.push(orderAsset);
    if (isOrderModule && kind === "script" && !originalVariant) {
      const original = new URL(url);
      original.searchParams.set("folio-observation-source", "1");
      if (orderAsset) orderAsset.status = 200;
      return route.fulfill({
        contentType: "text/javascript; charset=utf-8",
        body: publicSearchOrderModule(original.href),
      });
    }

    let response;
    try {
      if (originalVariant) url.searchParams.delete("folio-observation-source");
      response = await route.fetch({
        ...(originalVariant ? { url: url.href } : {}),
        maxRedirects: 0,
        timeout: 10000,
      });
    } catch {
      return route.abort("failed");
    }
    if (orderAsset) orderAsset.status = response.status();
    if (kind === "document") {
      documentReceipts.push({ route: url.pathname, status: response.status() });
    }
    if (homeRequests && url.href === home.href && ["document", "fetch", "xhr"].includes(kind)) {
      homeRequests.responses.push({ phase: homePhase, type: kind, status: response.status() });
    }
    const location = response.headers().location;
    if (response.status() >= 300 && response.status() < 400 && location) {
      const canonical = canonicalDestinations.get(url.href);
      const isCanonicalRedirect =
        kind === "document" &&
        canonical &&
        URL.canParse(location, url) &&
        new URL(location, url).href === canonical;
      if (!isCanonicalRedirect) return route.abort("blockedbyclient");
      // Chromium may skip route handlers after HTTP redirects. Start a fresh request instead.
      return route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        headers: { refresh: `0; url=${canonical}`, "cache-control": "no-store" },
        body: "",
      });
    }
    return route.fulfill({ response });
  });
}

async function visibleDarkChoice(page) {
  const options = { name: "深色", exact: true };
  const candidates = [
    page.getByRole("radio", options),
    page.getByRole("button", options),
    page.getByRole("option", options),
    page.getByText("深色", { exact: true }),
  ];
  for (const candidate of candidates) {
    const visible = candidate.filter({ visible: true });
    if ((await visible.count()) === 1) return visible;
  }
  return null;
}

async function associatedPaletteTrigger(page) {
  const selector = ':is(button, [role="button"])';
  const candidates = page.locator(selector).filter({ visible: true });
  const matches = await candidates.evaluateAll(controls => {
    const attributes = [
      "commandfor",
      "aria-controls",
      "popovertarget",
      "data-target",
      "data-dialog-target",
      "data-modal-target",
      "data-bs-target",
      "data-open-dialog",
    ];
    return controls.flatMap(control => {
      for (const attribute of attributes) {
        const value = control.getAttribute(attribute);
        if (!value || /\s/.test(value)) continue;
        if (attribute === "commandfor" && control.getAttribute("command") !== "show-modal") {
          continue;
        }
        const popoverAction = control.getAttribute("popovertargetaction");
        if (attribute === "popovertarget" && popoverAction === "hide") continue;
        const id = value.startsWith("#") ? value.slice(1) : value;
        const target = document.getElementById(id);
        const text = target?.textContent ?? "";
        const isPalette = ["外观与阅读设置", "背景色", "深色"].every(label => text.includes(label));
        if (isPalette) return [{ attribute, value: CSS.escape(value) }];
      }
      return [];
    });
  });
  if (matches.length === 0) {
    const disclosure = page
      .locator("details")
      .filter({ hasText: "外观与阅读设置" })
      .filter({ hasText: "背景色" })
      .locator(":scope > summary")
      .filter({ visible: true });
    return (await disclosure.count()) === 1 ? disclosure : null;
  }
  if (matches.length !== 1) return null;
  const match = matches[0];
  const trigger = page
    .locator(`${selector}[${match.attribute}="${match.value}"]`)
    .filter({ visible: true });
  return (await trigger.count()) === 1 ? trigger : null;
}

async function selectDarkTheme(page) {
  let choice = await visibleDarkChoice(page);
  if (!choice) {
    const paletteNames = [
      "调色盘",
      "打开调色盘",
      "外观与阅读设置",
      "阅读设置",
      "打开阅读设置",
      "外观设置",
      "主题设置",
      "切换主题",
      "Theme",
      "Theme settings",
      "Appearance and reading settings",
    ];
    const name = new RegExp("^(?:" + paletteNames.join("|") + ")$", "i");
    const currentThemeName = /^外观与阅读设置（当前主题：(灰色|绿色|米色|深色)）$/;
    const named = page
      .getByRole("button", { name })
      .or(page.getByRole("button", { name: currentThemeName }))
      .filter({ visible: true });
    const trigger = (await named.count()) === 1 ? named : await associatedPaletteTrigger(page);
    if (!trigger) return "palette_not_observed";
    await trigger.click();
    choice = await visibleDarkChoice(page);
  }
  if (!choice) return "dark_choice_not_observed";
  await choice.click();
  try {
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  } catch {
    return "theme_change_unverified";
  }
  await page.keyboard.press("Escape");
  return "dark_selected";
}

async function publicPaletteSignals(page) {
  return page.evaluate(() => {
    const labelPattern = /调色|主题|外观|阅读|设置|背景|palette|appearance|theme|settings|layout/i;
    const plainLabel = /^[\p{L}\p{N} ()（）·—/：_-]{1,36}$/u;
    const plainId = /^[a-z][a-z0-9_-]{0,31}$/i;
    const labels = new Set();
    const controlIds = new Set();
    let visibleTopControls = 0;
    const controls = document.querySelectorAll('button, summary, [role="button"]');
    for (const control of controls) {
      const bounds = control.getBoundingClientRect();
      if (
        bounds.width <= 0 ||
        bounds.height <= 0 ||
        bounds.top < 0 ||
        bounds.top > 120 ||
        getComputedStyle(control).visibility !== "visible"
      ) {
        continue;
      }
      visibleTopControls++;
      if (plainId.test(control.id)) controlIds.add(control.id);
      for (const value of [control.getAttribute("aria-label"), control.getAttribute("title")]) {
        if (value && labelPattern.test(value) && plainLabel.test(value)) labels.add(value);
      }
    }
    const choices = document.querySelectorAll("button, label, [role=radio], [role=option], span");
    const options = Array.from(choices).filter(element => element.textContent?.trim() === "深色");
    const dialogs = new Set();
    for (const option of options) {
      const dialog = option.closest("dialog, [role=dialog]");
      if (dialog?.id && plainId.test(dialog.id)) dialogs.add(dialog.id);
    }
    return {
      nearTopLabels: [...labels].slice(0, 8),
      nearTopControlIds: [...controlIds].slice(0, 12),
      visibleTopControls,
      associatedDialogIds: [...dialogs].slice(0, 2),
      darkOptions: options.length,
      visibleDarkOptions: options.filter(element => {
        const style = getComputedStyle(element);
        return element.getClientRects().length && style.visibility === "visible";
      }).length,
      darkInsidePopover: options.some(element => element.closest("[popover]")),
      darkInsideDetails: options.some(element => element.closest("details")),
      darkInsideDialog: options.some(element => element.closest("dialog, [role=dialog]")),
    };
  });
}

async function selectDarkForMobile(page) {
  const attempts = [];
  const missing = status => ["palette_not_observed", "dark_choice_not_observed"].includes(status);
  const tryPalette = async surface => {
    const width = await page.evaluate(() => window.innerWidth);
    const status = await selectDarkTheme(page);
    const attempt = { surface, width, status };
    if (surface === "home" && missing(status)) attempt.signals = await publicPaletteSignals(page);
    attempts.push(attempt);
    return status;
  };

  let selected = await tryPalette("tag-index");
  if (!missing(selected)) return { status: selected, attempts };

  let openedHome = false;
  try {
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    selected = await tryPalette("tag-index");
    if (missing(selected)) {
      openedHome = true;
      const response = await page.goto(home.href, {
        waitUntil: "domcontentloaded",
        timeout: 15000,
      });
      if (response?.ok() && page.url() === home.href) {
        selected = await tryPalette("home");
      } else {
        selected = "home_unavailable";
      }
    }
  } finally {
    await page.setViewportSize(viewport);
    if (openedHome) {
      await page.goto(index.href, { waitUntil: "domcontentloaded", timeout: 15000 });
    }
  }
  if (selected === "dark_selected") {
    try {
      await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    } catch {
      selected = "dark_not_retained_at_mobile_index";
    }
  }
  return { status: selected, attempts };
}

async function focusPredecessor(page) {
  return page.locator(tagLinks).evaluateAll((anchors, targets) => {
    const tabbable = anchors.filter(anchor => {
      return (
        anchor.tabIndex >= 0 &&
        anchor.getClientRects().length > 0 &&
        getComputedStyle(anchor).visibility === "visible" &&
        !anchor.closest("[inert]")
      );
    });
    const candidates = anchors.filter(anchor => targets.includes(anchor.href));
    const matches = candidates.filter(anchor => tabbable.includes(anchor));
    if (matches.length !== 1) {
      return { candidates: candidates.length, matches: matches.length, positioned: false };
    }
    const previous = tabbable[tabbable.indexOf(matches[0]) - 1];
    previous?.focus();
    return {
      candidates: candidates.length,
      matches: matches.length,
      positioned: Boolean(previous && previous === document.activeElement),
    };
  }, allowedDetails);
}

async function waitForDetail(page) {
  await page.waitForURL(url => allowedDetails.includes(url.href), {
    waitUntil: "domcontentloaded",
  });
  const heading = page.locator("main").getByRole("heading", { level: 1, name: /线性代数/ });
  await heading.waitFor();
}

async function observeDetailReturnLink(page) {
  const frames = [];
  let step = "reopen_tag";
  try {
    const control = await focusPredecessor(page);
    if (!control.positioned) return { status: "tag_predecessor_unavailable" };
    await page.keyboard.press("Tab");
    const tagFocused = await page.evaluate(hrefs => {
      return hrefs.includes(document.activeElement?.href);
    }, allowedDetails);
    if (!tagFocused) return { status: "tag_not_focused" };
    await page.keyboard.press("Enter");
    await waitForDetail(page);

    step = "find_return_link";
    const changeTag = page
      .locator("main")
      .getByRole("link", { name: "换个标签", exact: true })
      .filter({ visible: true });
    if ((await changeTag.count()) !== 1) return { status: "return_link_not_observed" };
    const knownIndex = await changeTag.evaluate((link, hrefs) => {
      return hrefs.includes(link.href) && !link.hasAttribute("download");
    }, allowedIndexes);
    if (!knownIndex) return { status: "return_destination_unverified" };

    step = "focus_return_link";
    const prepared = await page.locator("main a[href]").evaluateAll(anchors => {
      const first = anchors.find(link => {
        return (
          link.origin === location.origin &&
          link.pathname.startsWith("/posts/") &&
          link.tabIndex >= 0 &&
          link.getClientRects().length > 0 &&
          getComputedStyle(link).visibility === "visible" &&
          !link.closest("[inert]")
        );
      });
      first?.focus();
      return Boolean(first && first === document.activeElement);
    });
    if (!prepared) return { status: "article_link_not_focused" };
    await page.keyboard.press("Shift+Tab");
    const focus = await changeTag.evaluate((link, hrefs) => {
      return {
        active: link === document.activeElement && hrefs.includes(link.href),
        focusVisible: link.matches(":focus-visible"),
      };
    }, allowedIndexes);
    if (!focus.active) return { status: "return_link_not_focused", focus };
    frames.push(await capture(page, "detail_return_focused"));

    step = "return_via_link";
    await page.keyboard.press("Enter");
    await page.waitForURL(index.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    frames.push(await capture(page, "returned_via_link"));

    step = "back_to_detail";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await waitForDetail(page);
    frames.push(await capture(page, "detail_by_history"));
    return { status: "observed", focus, frames };
  } catch (error) {
    return { status: "incomplete", step, error: error.name, frames };
  }
}

async function observeTagArticle(page) {
  const frames = [];
  let step = "known_article";
  try {
    await waitForDetail(page);
    const changeTag = page
      .locator("main")
      .getByRole("link", { name: "换个标签", exact: true })
      .filter({ visible: true });
    if ((await changeTag.count()) !== 1) return { status: "tag_return_link_not_observed" };
    const knownIndex = await changeTag.evaluate((link, hrefs) => {
      return hrefs.includes(link.href);
    }, allowedIndexes);
    if (!knownIndex) return { status: "tag_return_destination_unverified" };

    step = "article_tab_focus";
    await changeTag.focus();
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(hrefs => {
      const link = document.activeElement;
      return {
        active: link?.matches("main a[href]:not([download])") && hrefs.includes(link.href),
        focusVisible: link?.matches(":focus-visible") ?? false,
      };
    }, allowedArticles);
    if (!focus.active) return { status: "known_article_not_focused", focus };
    frames.push(await capture(page, "article_focused"));

    step = "open_article";
    await page.keyboard.press("Enter");
    await page.waitForURL(article.href, { waitUntil: "domcontentloaded" });
    const heading = page.locator("main").getByRole("heading", {
      level: 1,
      name: /线性代数核心公式与解题方法/,
    });
    await heading.waitFor();
    frames.push(await capture(page, "article_open"));

    step = "back_to_tag";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await waitForDetail(page);
    frames.push(await capture(page, "tag_after_article"));
    return { status: "observed", focus, frames };
  } catch (error) {
    return { status: "incomplete", step, error: error.name, frames };
  }
}

async function observeSelectionControls(page) {
  const main = page.locator("main");
  const visibleCount = selector => main.locator(selector).filter({ visible: true }).count();
  const [multiple, checkboxes, toggles, searches] = await Promise.all([
    visibleCount("select[multiple], [aria-multiselectable=true]"),
    visibleCount('input[type="checkbox"], [role="checkbox"]'),
    visibleCount("button[aria-pressed], [role=button][aria-pressed]"),
    visibleCount('input[type="search"], [role="searchbox"]'),
  ]);
  return { multiple, checkboxes, toggles, searches };
}

async function publicArticlePaths(page) {
  return page.locator("main a[href]:not([download])").evaluateAll(links => {
    const paths = links
      .filter(link => link.origin === location.origin && link.pathname.startsWith("/posts/"))
      .map(link => link.pathname);
    return [...new Set(paths)].sort();
  });
}

async function observeAlternateTag(page) {
  const frames = [];
  let step = "primary_membership";
  try {
    const primary = await publicArticlePaths(page);
    if (!primary.length) return { status: "primary_articles_unavailable" };
    step = "return_to_index";
    const changeTag = page
      .locator("main")
      .getByRole("link", { name: "换个标签", exact: true })
      .filter({ visible: true });
    if ((await changeTag.count()) !== 1) return { status: "alternate_return_link_unavailable" };
    const knownIndex = await changeTag.evaluate(
      (link, hrefs) => hrefs.includes(link.href) && !link.hasAttribute("download"),
      allowedIndexes
    );
    if (!knownIndex) return { status: "alternate_return_destination_unverified" };
    await changeTag.press("Enter");
    await page.waitForURL(index.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    const indexControls = await observeSelectionControls(page);
    frames.push(await capture(page, "alternate_index", allowedAlternates));

    step = "open_alternate";
    const tag = page
      .locator("main")
      .getByRole("link", { name: /^高等数学\s*\d+\s*(?:篇)?$/ })
      .filter({ visible: true });
    if ((await tag.count()) !== 1) {
      return { status: "alternate_tag_unavailable", indexControls, frames };
    }
    const knownAlternate = await tag.evaluate(
      (link, hrefs) => hrefs.includes(link.href) && !link.hasAttribute("download"),
      allowedAlternates
    );
    if (!knownAlternate) {
      return { status: "alternate_destination_unverified", indexControls, frames };
    }
    await tag.press("Enter");
    await page.waitForURL(alternate.href, { waitUntil: "domcontentloaded" });
    await page
      .locator("main")
      .getByRole("heading", { level: 1, name: /高等数学/ })
      .waitFor();
    const alternateArticles = await publicArticlePaths(page);
    const detailControls = await observeSelectionControls(page);
    frames.push(await capture(page, "alternate_detail", allowedAlternates));

    step = "history_to_index";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(index.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    frames.push(await capture(page, "index_after_alternate", allowedAlternates));

    step = "history_to_primary";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await waitForDetail(page);
    const restored = await publicArticlePaths(page);
    frames.push(await capture(page, "primary_after_alternate"));

    const alternateSet = new Set(alternateArticles);
    const common = primary.filter(route => alternateSet.has(route)).length;
    return {
      status: alternateArticles.length ? "observed" : "alternate_articles_unavailable",
      indexControls,
      detailControls,
      memberships: {
        primary: primary.length,
        alternate: alternateArticles.length,
        common,
        primaryRestored:
          restored.length === primary.length && primary.every((route, i) => route === restored[i]),
      },
      frames,
    };
  } catch (error) {
    return { status: "incomplete", step, error: error.name, frames };
  }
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
  const documentReceipts = [];
  let step = "open_index";
  let themeSelection = "default";
  let paletteAttempts = [];
  try {
    await routeReadOnly(context, documentReceipts);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(index.href, { waitUntil: "domcontentloaded", timeout: 15000 });
    if (!response?.ok() || page.url() !== index.href) {
      return { colorScheme, status: "index_unavailable", httpStatus: response?.status() ?? null };
    }
    if (colorScheme === "dark") {
      try {
        const selected = await selectDarkForMobile(page);
        themeSelection = selected.status;
        paletteAttempts = selected.attempts;
      } catch (error) {
        themeSelection = error.name;
      }
    }
    frames.push(await capture(page, "index"));

    step = "tab_to_tag";
    const control = await focusPredecessor(page);
    if (!control.positioned) {
      return {
        colorScheme,
        themeSelection,
        status: "tag_predecessor_unavailable",
        control,
        frames,
      };
    }
    await page.keyboard.press("Tab");
    const focused = await capture(page, "tag_focused");
    frames.push(focused);
    if (!focused.selectedTagFocused) {
      return { colorScheme, themeSelection, status: "tag_not_focused", frames };
    }

    step = "open_detail";
    await page.keyboard.press("Enter");
    await waitForDetail(page);
    frames.push(await capture(page, "detail"));

    step = "reload_detail";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await waitForDetail(page);
    if (!reloaded?.ok()) {
      return { colorScheme, themeSelection, status: "reload_unverified", frames };
    }
    frames.push(await capture(page, "detail_reloaded"));

    step = "return_to_index";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(index.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    frames.push(await capture(page, "returned"));
    const returnLink = await observeDetailReturnLink(page);
    const articlePath = returnLink.status === "observed" ? await observeTagArticle(page) : null;
    const alternateTag =
      articlePath?.status === "observed" ? await observeAlternateTag(page) : null;
    return {
      colorScheme,
      themeSelection,
      status: "observed",
      paletteAttempts,
      frames,
      documentReceipts,
      returnLink,
      articlePath,
      alternateTag,
    };
  } catch (error) {
    return { colorScheme, themeSelection, status: "incomplete", step, error: error.name, frames };
  } finally {
    await context.close();
  }
}

async function captureArchive(page, phase, expectedArticle) {
  const observation = await capture(page, phase, allowedArticles);
  const archiveMetrics = await page.evaluate(
    ({ archivePath, articleUrls }) => {
      if (location.pathname !== archivePath) return null;
      const main = document.querySelector("main");
      const links = Array.from(main?.querySelectorAll("a[href]:not([download])") ?? []);
      const articlePaths = new Set(
        links
          .filter(link => link.origin === location.origin && link.pathname.startsWith("/posts/"))
          .map(link => link.pathname)
      );
      const selected = links.filter(link => articleUrls.includes(link.href));
      const groups = [];
      let currentGroup = null;
      for (const element of main?.querySelectorAll("h2, a[href]:not([download])") ?? []) {
        if (element.matches("h2")) {
          const label = element.textContent.trim();
          const match = label.match(/^(20\d{2}|未标注(?:日期)?|未注明日期)\s*(\d+)\s*篇$/);
          currentGroup = match
            ? {
                year: /^\d{4}$/.test(match[1]) ? Number(match[1]) : null,
                count: Number(match[2]),
                paths: new Set(),
              }
            : null;
          if (currentGroup) groups.push(currentGroup);
        } else if (
          currentGroup &&
          element.origin === location.origin &&
          element.pathname.startsWith("/posts/")
        ) {
          currentGroup.paths.add(element.pathname);
        }
      }
      const measuredGroups = groups.map(({ year, count, paths }) => ({
        year,
        count,
        linkedArticlePaths: paths.size,
      }));
      const declaration = Array.from(main?.querySelectorAll("p") ?? [], p => p.textContent.trim())
        .map(text => text.match(/^(\d+)\s*篇[，,]/))
        .find(Boolean);
      return {
        yearGroups: measuredGroups.filter(group => group.year !== null),
        undatedGroups: measuredGroups.filter(group => group.year === null),
        articlePaths: articlePaths.size,
        declaredTotal: declaration ? Number(declaration[1]) : null,
        selectedCount: selected.length,
        selectedFocused: selected.some(link => link === document.activeElement),
        selectedFocusVisible: selected.some(
          link => link === document.activeElement && link.matches(":focus-visible")
        ),
      };
    },
    { archivePath: archive.pathname, articleUrls: allowedArticles }
  );
  return { ...observation, archiveMetrics, expectedArticle };
}

function newViewportContext(browser, dimensions) {
  const mobile = dimensions.width <= 390;
  return browser.newContext({
    viewport: dimensions,
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    locale: "zh-CN",
    colorScheme: "light",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    acceptDownloads: false,
  });
}

async function captureUndatedArchive(page, heading, phase) {
  await heading.scrollIntoViewIfNeeded();
  const frame = await capture(page, phase);
  const list = await heading.evaluate(element => {
    const main = element.closest("main");
    const follow = (a, b) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const next = Array.from(main.querySelectorAll("h2")).find(candidate =>
      follow(element, candidate)
    );
    const itemSelector = 'li, [role="listitem"]';
    const anchorSelector = "a[href]:not([download])";
    const roleLinkSelector = '[role="link"]';
    const linkSelector = `${anchorSelector}, ${roleLinkSelector}`;
    const rows = Array.from(main.querySelectorAll(itemSelector)).filter(
      row =>
        follow(element, row) && (!next || follow(row, next)) && !row.querySelector(itemSelector)
    );
    const rowsWith = selector =>
      rows.filter(row => row.closest(selector) || row.querySelector(selector)).length;
    const hasArticleHref = row => {
      const anchors = Array.from(row.querySelectorAll(anchorSelector));
      const wrappingLink = row.closest(anchorSelector);
      if (wrappingLink) anchors.push(wrappingLink);
      return anchors.some(
        link => link.origin === location.origin && link.pathname.startsWith("/posts/")
      );
    };
    const declaration = element.textContent.match(/(\d+)\s*篇/);
    return {
      declared: declaration ? Number(declaration[1]) : null,
      leafRows: rows.length,
      linkedRows: rowsWith(linkSelector),
      rowsWithAnchor: rowsWith(anchorSelector),
      rowsWithLinkRole: rowsWith(roleLinkSelector),
      rowsWithArticleHref: rows.filter(hasArticleHref).length,
      rowsWithButtons: rows.filter(row => row.querySelector("button")).length,
    };
  });
  return { ...frame, undatedList: list };
}

async function observeArchive(browser, dimensions) {
  const context = await newViewportContext(browser, dimensions);
  const frames = [];
  const documentReceipts = [];
  let step = "open_archive";
  let paletteSelection;
  try {
    await routeReadOnly(context, documentReceipts);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(archive.href, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    if (!response?.ok() || page.url() !== archive.href) {
      return { status: "archive_unavailable", dimensions, httpStatus: response?.status() ?? null };
    }
    const main = page.locator("main");
    const heading = main.getByRole("heading", { level: 1, name: "归档", exact: true });
    await heading.waitFor();
    if (archiveUndated) {
      const undated = main.getByRole("heading", {
        level: 2,
        name: /^(未标注(?:日期)?|未注明日期)\s*\d+\s*篇$/,
      });
      step = "open_undated_archive";
      await undated.waitFor();
      frames.push(await captureUndatedArchive(page, undated, "archive_undated"));
      step = "reload_undated_archive";
      const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
      await undated.waitFor();
      frames.push(await captureUndatedArchive(page, undated, "archive_undated_reloaded"));
      return {
        status: reloaded?.ok() ? "observed" : "reload_unverified",
        dimensions,
        frames,
        documentReceipts,
      };
    }
    if (archiveDark) {
      step = "select_archive_dark_palette";
      paletteSelection = await selectDarkTheme(page);
      if (paletteSelection !== "dark_selected") {
        return {
          status: "dark_palette_unverified",
          dimensions,
          paletteSelection,
          documentReceipts,
        };
      }
    }
    frames.push(await captureArchive(page, "archive_initial", false));

    step = "open_archived_article";
    const link = main
      .getByRole("link", { name: /线性代数核心公式与解题方法/ })
      .filter({ visible: true });
    if ((await link.count()) !== 1) {
      return { status: "archive_link_not_observed", dimensions, frames };
    }
    const verified = await link.evaluate(
      (element, hrefs) => hrefs.includes(element.href) && !element.hasAttribute("download"),
      allowedArticles
    );
    if (!verified) return { status: "archive_link_unverified", dimensions, frames };
    await link.focus();
    frames.push(await captureArchive(page, "archive_article_focused", false));
    await link.press("Enter");
    await page.waitForURL(article.href, { waitUntil: "domcontentloaded" });
    await main.getByRole("heading", { level: 1, name: /线性代数核心公式与解题方法/ }).waitFor();
    frames.push(await captureArchive(page, "archive_article_open", true));

    step = "return_to_archive";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(archive.href, { waitUntil: "domcontentloaded" });
    await heading.waitFor();
    frames.push(await captureArchive(page, "archive_returned", false));

    step = "reload_archive";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await heading.waitFor();
    frames.push(await captureArchive(page, "archive_reloaded", false));
    let status = reloaded?.ok() ? "observed" : "reload_unverified";
    if (archiveDark && frames.some(frame => frame.actualTheme !== "dark")) {
      status = "dark_palette_not_preserved";
    }
    return { status, dimensions, paletteSelection, frames, documentReceipts };
  } catch (error) {
    return {
      status: "incomplete",
      dimensions,
      step,
      error: error.name,
      paletteSelection,
      frames,
      documentReceipts,
    };
  } finally {
    await context.close();
  }
}

async function capturePosts(page, phase) {
  const frame = await capture(page, phase);
  const metrics = await page.evaluate(
    ({ hub, category }) => {
      const main = document.querySelector("main");
      const links = Array.from(main?.querySelectorAll("a[href]:not([download])") ?? []);
      const localPaths = links.filter(link => link.origin === location.origin);
      const pathsWithPrefix = prefix =>
        new Set(localPaths.map(link => link.pathname).filter(path => path.startsWith(prefix))).size;
      const selected = localPaths.find(link => category.includes(link.href));
      const controls = main?.querySelectorAll('a[href], button, [role="button"]') ?? [];
      const paginationSignals = Array.from(controls).filter(control => {
        const label = (control.getAttribute("aria-label") || control.textContent).trim();
        const rel = (control.getAttribute("rel") || "").split(/\s+/);
        const paginationName = /^(上一页|下一页|上一页面|下一页面|previous page|next page)$/i;
        return (
          control.getClientRects().length > 0 &&
          getComputedStyle(control).visibility === "visible" &&
          (paginationName.test(label) || rel.includes("next") || rel.includes("prev"))
        );
      }).length;
      const hubText =
        location.pathname === hub
          ? Array.from(main?.querySelectorAll("p") ?? [], p => p.textContent.trim())
              .map(text => text.match(/^(\d+)\s*篇按分类/))
              .find(Boolean)
          : null;
      const graduateBadge = selected?.textContent.match(/(\d+)\s*篇/);
      return {
        categoryPaths: pathsWithPrefix("/categories/"),
        articlePaths: pathsWithPrefix("/posts/"),
        paginationSignals,
        declaredHubArticles: hubText ? Number(hubText[1]) : null,
        declaredGraduateArticles: graduateBadge ? Number(graduateBadge[1]) : null,
        graduateFocused: Boolean(selected && selected === document.activeElement),
        graduateFocusVisible: Boolean(
          selected && selected === document.activeElement && selected.matches(":focus-visible")
        ),
      };
    },
    { hub: posts.pathname, category: [graduate.href, graduateAlias.href] }
  );
  return { ...frame, metrics };
}

async function observePostsHub(browser, dimensions) {
  const context = await newViewportContext(browser, dimensions);
  const frames = [];
  const documentReceipts = [];
  let step = "open_posts";
  try {
    await routeReadOnly(context, documentReceipts);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(posts.href, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    if (!response?.ok() || page.url() !== posts.href) {
      return { status: "posts_unavailable", dimensions, httpStatus: response?.status() ?? null };
    }
    const main = page.locator("main");
    const categories = main.getByRole("heading", { name: "全部学科与专栏分类", exact: true });
    await categories.waitFor();
    frames.push(await capturePosts(page, "posts_initial"));

    step = "open_graduate_category";
    const link = main.getByRole("link", { name: /硕士研究生招生考试/ }).filter({ visible: true });
    if ((await link.count()) !== 1) {
      return { status: "category_link_not_observed", dimensions, frames };
    }
    const verified = await link.evaluate(
      (element, hrefs) => hrefs.includes(element.href) && !element.hasAttribute("download"),
      [graduate.href, graduateAlias.href]
    );
    if (!verified) return { status: "category_link_unverified", dimensions, frames };
    await link.focus();
    frames.push(await capturePosts(page, "posts_category_focused"));
    await link.press("Enter");
    await page.waitForURL(graduate.href, { waitUntil: "domcontentloaded" });
    const heading = main.getByRole("heading", { level: 1, name: /硕士研究生招生考试/ });
    await heading.waitFor();
    frames.push(await capturePosts(page, "posts_category_open"));

    step = "return_to_posts";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(posts.href, { waitUntil: "domcontentloaded" });
    await categories.waitFor();
    frames.push(await capturePosts(page, "posts_returned"));

    step = "reload_posts";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await categories.waitFor();
    frames.push(await capturePosts(page, "posts_reloaded"));
    return {
      status: reloaded?.ok() ? "observed" : "reload_unverified",
      dimensions,
      frames,
      documentReceipts,
    };
  } catch (error) {
    return { status: "incomplete", dimensions, step, error: error.name, frames, documentReceipts };
  } finally {
    await context.close();
  }
}

async function observeHomeCategoryCards(page, main, homeHeading, frames, documentReceipts) {
  const title = main.getByRole("heading", { level: 2, name: "分类导航", exact: true });
  await title.waitFor();
  const section = title.locator("xpath=ancestor::section[1]");
  const card = section
    .getByRole("heading", { level: 3, name: "硕士研究生招生考试", exact: true })
    .getByRole("link");
  await card.waitFor();
  const accepted = await card.evaluate(
    (link, urls) =>
      urls.includes(link.href) &&
      !link.hasAttribute("download") &&
      (!link.target || link.target === "_self"),
    [graduate.href, graduateAlias.href]
  );
  if (!accepted) return { status: "home_card_target_unverified" };

  const countCards = () =>
    section.evaluate(region => {
      const routes = (selector, pattern) => {
        const matches = new Set();
        for (const link of region.querySelectorAll(selector)) {
          const url = new URL(link.href);
          if (
            url.origin === location.origin &&
            !url.search &&
            !url.hash &&
            link.getClientRects().length > 0 &&
            pattern.test(url.pathname)
          ) {
            matches.add(url.pathname.replace(/\/$/, ""));
          }
        }
        return matches.size;
      };
      return {
        rootCategories: routes("h3 a[href]", /^\/categories\/[a-z0-9_-]+\/?$/i),
        subcategories: routes("a[href]", /^\/categories\/[a-z0-9_-]+\/[a-z0-9_/-]+$/i),
      };
    });

  const before = await countCards();
  await card.scrollIntoViewIfNeeded();
  const visible = await card.evaluate(link => {
    const box = link.getBoundingClientRect();
    return box.height > 0 && box.top < innerHeight && box.bottom > 0;
  });
  frames.push(await capture(page, "home_cards_before"));
  let keyboard;
  if (homeCardsKeyboard) {
    const tabs = await tabToCategoryControl(page, card);
    if (tabs === null) return { status: "home_card_tab_unverified", before, visible };
    const forward = await inspectLinkFocus(card, "card");
    frames.push(await capture(page, "home_cards_focused"));
    await page.keyboard.press("Tab");
    const departure = await inspectLinkFocus(card, "card");
    await page.keyboard.press("Shift+Tab");
    const reverse = await inspectLinkFocus(card, "card");
    frames.push(await capture(page, "home_cards_refocused"));
    keyboard = { tabs, forward, departure, reverse };
    if (departure.focused || !reverse.focusVisible) {
      return { status: "home_card_reverse_focus_unverified", before, visible, keyboard };
    }
    await page.keyboard.press("Enter");
  } else {
    await card.click();
  }
  await page.waitForURL(graduate.href, { waitUntil: "domcontentloaded" });
  await main.getByRole("heading", { level: 1, name: /硕士研究生招生考试/ }).waitFor();
  const response = documentReceipts.some(
    entry => entry.route === graduate.pathname && entry.status === 200
  );
  frames.push(await capture(page, "home_cards_open"));

  await page.goBack({ waitUntil: "domcontentloaded" });
  await page.waitForURL(home.href);
  await homeHeading.waitFor();
  await card.waitFor();
  const after = await countCards();
  if (keyboard) keyboard.returned = await inspectLinkFocus(card, "card");
  await card.scrollIntoViewIfNeeded();
  frames.push(await capture(page, "home_cards_returned"));
  const verified = visible && response && before.rootCategories > 0 && after.rootCategories > 0;
  return {
    status: verified ? "observed" : "home_card_observation_unverified",
    before,
    after,
    visible,
    response,
    ...(keyboard ? { keyboard } : {}),
  };
}

async function observePublicSearchOrder(page, frames, assets) {
  const main = page.locator("main");
  const input = main.locator('input:is([type="search"], [name="q"])').filter({ visible: true });
  const results = main.locator('a[href*="/posts/"]').filter({ visible: true });
  const hrefs = [article.pathname, articleAlias.pathname, ...allowedArticles];
  const target = main
    .locator(hrefs.map(href => `a[href="${href}"]`).join(", "))
    .filter({ visible: true })
    .first();
  const waitForPhase = (field, index) =>
    page.waitForFunction(
      ({ field, index }) => {
        const trace = JSON.parse(document.documentElement.dataset.referenceSearchOrder ?? "{}");
        return Array.isArray(trace[field]) && trace[field].includes(index);
      },
      { field, index },
      { timeout: 8000 }
    );
  const release = index =>
    page.evaluate(value => {
      document.dispatchEvent(new CustomEvent("folio-reference-release-query", { detail: value }));
    }, index);
  const selected = searchOrderQueries[1];
  const inspect = async () => {
    const paths = await results.evaluateAll(links => {
      const urls = links.map(link => new URL(link.href));
      const paths = urls.filter(url => url.origin === location.origin).map(url => url.pathname);
      return [...new Set(paths)];
    });
    return {
      urlMatchesNewest: new URL(page.url()).searchParams.get("q") === selected,
      inputMatchesNewest: (await input.inputValue()) === selected,
      selectedResultVisible: await target.isVisible(),
      visibleResultPaths: paths.length,
      orderedResultSha256: createHash("sha256").update(JSON.stringify(paths)).digest("hex"),
    };
  };
  const readTrace = () =>
    page.evaluate(() => {
      const value = JSON.parse(document.documentElement.dataset.referenceSearchOrder ?? "{}");
      const phase = key =>
        Array.isArray(value[key]) ? value[key].slice(0, 6).filter(i => i === 0 || i === 1) : [];
      return {
        moduleLoaded: Number.isInteger(value.instanceCalls),
        instanceCalls: value.instanceCalls ?? 0,
        calls: Array.isArray(value.calls) ? value.calls.slice(0, 8) : [],
        started: phase("started"),
        ready: phase("ready"),
        finished: phase("finished"),
      };
    });

  let step = "open_search_document";
  try {
    await page.goto(new URL("/search/", home).href, { waitUntil: "domcontentloaded" });
    step = "submit_older_query";
    await input.fill(searchOrderQueries[0]);
    await input.press("Enter");
    step = "wait_for_older_response";
    await waitForPhase("ready", 0);
    step = "submit_newer_query";
    await input.fill(selected);
    await input.press("Enter");
    step = "wait_for_newer_response";
    await waitForPhase("ready", 1);
    await release(1);
    step = "wait_for_newer_result";
    await target.waitFor({ timeout: 8000 });
    const before = await inspect();
    frames.push(await capture(page, "search_order_newer"));

    await release(0);
    step = "wait_for_older_delivery";
    await waitForPhase("finished", 0);
    const observationMs = 850;
    await page.waitForTimeout(observationMs);
    const after = await inspect();
    const trace = await readTrace();
    frames.push(await capture(page, "search_order_older_settled"));
    const stableResults =
      [before, after].every(
        state => state.urlMatchesNewest && state.inputMatchesNewest && state.selectedResultVisible
      ) &&
      before.visibleResultPaths > 0 &&
      before.visibleResultPaths === after.visibleResultPaths &&
      before.orderedResultSha256 === after.orderedResultSha256;
    const olderResponseLast = JSON.stringify(trace.finished) === "[1,0]";
    return {
      status: olderResponseLast && stableResults ? "observed" : "response_order_unverified",
      observationMs,
      before,
      after,
      trace,
      assets,
    };
  } catch (error) {
    return {
      status: "incomplete",
      step,
      error: error.name,
      trace: await readTrace().catch(() => null),
      assets,
    };
  }
}

function readPublicSearchRetryState({ selector, query, title, phase }) {
  const main = document.querySelector("main");
  const inputs = [...(main?.querySelectorAll(selector) ?? [])];
  const visibleInputs = inputs.filter(input => {
    const bounds = input.getBoundingClientRect();
    const visibility = getComputedStyle(input).visibility;
    return bounds.width > 0 && bounds.height > 0 && visibility === "visible";
  });
  const input = visibleInputs.length === 1 ? visibleInputs[0] : null;
  const text = main?.innerText ?? "";
  const loadingLabel = main?.querySelector("[data-searching]")?.getAttribute("data-searching");
  const errorLabel = main?.querySelector("[data-unavailable]")?.getAttribute("data-unavailable");
  const hasLabel = label => Boolean(label?.trim() && text.includes(label.trim()));
  const searching =
    hasLabel(loadingLabel) ||
    /(?:Searching(?:…|\.{3})|正在搜索(?:…|\.{3})|搜索中(?:…|\.{3})?)/i.test(text);
  const unavailable =
    hasLabel(errorLabel) ||
    /Search (?:is )?(?:temporarily )?unavailable/i.test(text) ||
    /搜索(?:服务)?(?:暂时)?(?:不可用|失败)/.test(text);
  if (phase === "loading") return searching && !unavailable;
  if (phase === "unavailable") return unavailable && !searching;
  const inputRetained = input?.value === query;
  const urlRetained = new URL(location.href).searchParams.get("q") === query;
  return {
    candidateInputs: inputs.length,
    visibleCandidateInputs: visibleInputs.length,
    inputRetained,
    urlRetained,
    queryRetained: inputRetained && urlRetained,
    searching,
    unavailable,
    resultVisible: text.includes(title),
    filterOptionVisible: text.includes("fixture-note"),
  };
}

async function observePublicSearchDeparture(page, input, target, frames) {
  const searchRoute = url => url.origin === home.origin && searchPagePaths.includes(url.pathname);
  const articleRoute = url => allowedArticles.includes(url.origin + url.pathname);
  const savedSearch = () => page.evaluate(() => sessionStorage.getItem("folio-search-back"));
  const initialUrl = new URL(page.url());
  if (
    !searchRoute(initialUrl) ||
    initialUrl.searchParams.get("q") !== searchHistoryQuery ||
    (await input.inputValue()) !== searchHistoryQuery ||
    !(await target.isVisible())
  ) {
    return { status: "incomplete", step: "departure_starting_query" };
  }
  const initialSaved = await savedSearch();

  await input.evaluate((element, draft) => {
    const schedule = window.setTimeout;
    const cancel = window.clearTimeout;
    const restore = () => {
      window.setTimeout = schedule;
      window.clearTimeout = cancel;
    };
    const searchRoot = element.closest("#folio-search-root") ?? element;
    const trial = {
      restore,
      release: null,
      cancelled: false,
      detached: () => !searchRoot.isConnected,
    };
    globalThis.folioReferenceSearchDeparture = trial;
    window.setTimeout = (callback, delay, ...args) => {
      if (delay !== 220 || typeof callback !== "function" || element.value !== draft) {
        return schedule(callback, delay, ...args);
      }
      window.setTimeout = schedule;
      const held = schedule(() => {}, 60_000);
      window.clearTimeout = id => {
        if (id === held) trial.cancelled = true;
        cancel(id);
      };
      trial.release = () => {
        restore();
        cancel(held);
        if (!trial.cancelled) callback(...args);
        return trial.cancelled ? "cancelled" : "released";
      };
      return held;
    };
  }, searchDepartureDraft);
  await input.fill(searchDepartureDraft);
  const timerHeld = await page.evaluate(() => {
    const trial = globalThis.folioReferenceSearchDeparture;
    if (trial?.release) return true;
    trial?.restore();
    return false;
  });
  const pending = {
    timerHeld,
    draftVisible: (await input.inputValue()) === searchDepartureDraft,
    urlMatchesQuery: new URL(page.url()).searchParams.get("q") === searchHistoryQuery,
    resultVisible: await target.isVisible(),
  };
  if (!Object.values(pending).every(Boolean)) {
    return { status: "incomplete", step: "departure_pending_edit", pending };
  }
  frames.push(await capture(page, "search_departure_queued"));

  await target.click();
  await page.waitForURL(articleRoute);
  await page
    .locator("main")
    .getByRole("heading", { level: 1 })
    .filter({ visible: true })
    .first()
    .waitFor();
  await page
    .waitForFunction(
      () => {
        const trial = globalThis.folioReferenceSearchDeparture;
        return !trial || trial.detached();
      },
      undefined,
      { timeout: 4000 }
    )
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
    });
  const queryBeforeRelease = new URL(page.url()).searchParams.has("q");
  const savedBeforeRelease = await savedSearch();
  const release = await page.evaluate(() => {
    const trial = globalThis.folioReferenceSearchDeparture;
    if (!trial) return "document_replaced";
    if (!trial.detached()) {
      trial.restore();
      return "search_still_connected";
    }
    return trial.release();
  });
  frames.push(await capture(page, "search_departure_landed"));
  const saved = await savedSearch();
  const landed = {
    queryPresent: new URL(page.url()).searchParams.has("q"),
    saved: initialSaved === null ? "not_observed" : saved === initialSaved ? "same" : "changed",
  };

  await page.goBack({ waitUntil: "domcontentloaded" });
  await page.waitForURL(searchRoute);
  await input.waitFor();
  const resultRestored = await target
    .waitFor({ timeout: 5000 })
    .then(() => true)
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
      return false;
    });
  const returned = {
    urlMatchesQuery: new URL(page.url()).searchParams.get("q") === searchHistoryQuery,
    inputMatchesQuery: (await input.inputValue()) === searchHistoryQuery,
    resultRestored,
  };
  frames.push(await capture(page, "search_departure_back"));
  return {
    status: release === "released" || release === "cancelled" ? "observed" : "incomplete",
    pending,
    release,
    beforeRelease: {
      queryPresent: queryBeforeRelease,
      matchesInitialSaved: savedBeforeRelease === initialSaved,
    },
    landed,
    returned,
  };
}

async function observePublicSearchExcerpt(page, frames) {
  const route = new URL("/search/", home);
  await page.goto(route.href, { waitUntil: "domcontentloaded" });
  const input = page.locator(`main :is(${publicSearchInput})`).filter({ visible: true });
  await input.waitFor();
  await input.fill(searchHistoryQuery);
  await input.press("Enter");
  const matchingArticle = [article.pathname, articleAlias.pathname]
    .map(href => `main a[href="${href}"]`)
    .join(", ");
  const result = page.locator(matchingArticle).filter({ visible: true }).first();
  await result.waitFor({ timeout: 12000 }).catch(error => {
    if (error.name !== "TimeoutError") throw error;
  });
  frames.push(await capture(page, "search_excerpt_controls"));
  const queryMatches = new URL(page.url()).searchParams.get("q") === searchHistoryQuery;
  if (!(await result.isVisible())) return { status: "result_not_observed", queryMatches };

  const excerpt = await result.evaluate(link => {
    const card = link.closest(".folio-search-result-card, article, li");
    const selector = '[class*="excerpt"], p';
    const node = link.querySelector(selector) ?? card?.querySelector(selector);
    if (!node) return null;
    const box = node.getBoundingClientRect();
    const value = node.textContent ?? "";
    return {
      visible: box.width > 0 && box.height > 0 && getComputedStyle(node).visibility === "visible",
      characters: value.trim().length,
      testedPathVisible: value.includes("graduate-entrance/"),
      width: Math.round(box.width),
      height: Math.round(box.height),
    };
  });
  return {
    status: excerpt?.visible ? "excerpt_observed" : "excerpt_not_observed",
    queryMatches,
    excerpt,
  };
}

async function readPublicSearchResults(results) {
  return results.evaluateAll(links => {
    const post = link => {
      const url = new URL(link.href);
      return url.origin === location.origin && url.pathname.startsWith("/posts/")
        ? url.pathname
        : null;
    };
    const anchors = links.filter(link => post(link));
    const paths = anchors.map(post);
    for (
      let item = anchors[0]?.parentElement;
      item?.parentElement;
      item = item.parentElement
    ) {
      const entries = Array.from(item.parentElement.children)
        .map(element => ({
          tag: element.tagName,
          paths: anchors.filter(link => element.contains(link)).map(post),
        }))
        .filter(entry => entry.paths.length > 0);
      if (
        entries.length > 1 &&
        entries.reduce((sum, entry) => sum + entry.paths.length, 0) === anchors.length &&
        entries.every(
          entry => entry.tag === item.tagName && new Set(entry.paths).size === 1
        )
      ) {
        return { paths, primaryPaths: entries.map(entry => entry.paths[0]) };
      }
    }
    return { paths, primaryPaths: null };
  });
}

async function publicResultContainer(main, pagination) {
  const area = pagination.locator(
    "xpath=ancestor::*[self::main or ancestor::main][.//a[contains(@href, '/posts/')]][1]"
  );
  if ((await area.count()) !== 1) return null;
  const selector = await area.evaluate(element => {
    const parts = [];
    for (let node = element; node.localName !== "main"; node = node.parentElement) {
      const siblings = Array.from(node.parentElement.children).filter(
        sibling => sibling.localName === node.localName
      );
      parts.unshift(`${node.localName}:nth-of-type(${siblings.indexOf(node) + 1})`);
    }
    return parts.join(" > ");
  });
  return selector ? main.locator(`:scope > ${selector}`) : null;
}

async function observePublicSearchCategoryTree(page, frames) {
  const indexTraffic = { requested: 0, succeeded: 0, httpErrors: 0, failed: 0 };
  const isIndexRequest = request => {
    const url = new URL(request.url());
    return url.origin === home.origin && url.pathname.includes("/pagefind/");
  };
  page.on("request", request => {
    if (isIndexRequest(request)) indexTraffic.requested++;
  });
  page.on("response", response => {
    if (!isIndexRequest(response.request())) return;
    if (response.ok()) indexTraffic.succeeded++;
    if (response.status() >= 400) indexTraffic.httpErrors++;
  });
  page.on("requestfailed", request => {
    if (isIndexRequest(request)) indexTraffic.failed++;
  });
  const route = new URL("/search/", home);
  await page.goto(route.href, { waitUntil: "domcontentloaded" });
  const main = page.locator("main");
  const input = main.locator(publicSearchInput).filter({ visible: true });
  await input.waitFor();

  const filterHeading = main.getByText(/^(分类|筛选|分类筛选|Filters|Categories)$/u);
  const disclosures = main.locator(
    'summary, button[aria-expanded], [role="button"][aria-expanded]'
  );
  const chips = main.locator('button[aria-pressed], [role="button"][aria-pressed]');
  const signal = async () => ({
    headings: await filterHeading.filter({ visible: true }).count(),
    visibleDisclosures: await disclosures.filter({ visible: true }).count(),
    visiblePressedControls: await chips.filter({ visible: true }).count(),
    knownCategoryLabels: await main
      .getByText(/^(硕士研究生招生考试|考研数学|计算机408)$/u)
      .filter({ visible: true })
      .count(),
  });
  const initial = await signal();
  frames.push(await capture(page, "search_category_controls"));
  await input.fill(categorySearchQuery);
  await input.press("Enter");

  const list = main.locator('ol#folio-search-results, [role="list"]#folio-search-results');
  const liveStatus = main.locator('#folio-search-status[aria-live="polite"]');
  const more = main.locator("button#folio-search-more");
  const empty = main.locator("#folio-search-empty");
  const linkSelector = 'a[href*="/posts/"]';
  const resultLinks = main.locator(linkSelector).filter({ visible: true });
  let stableResultsArea = null;
  const readVisiblePaths = links =>
    links.evaluateAll(anchors => {
      const paths = new Set();
      for (const anchor of anchors) {
        const url = new URL(anchor.href);
        if (url.origin === location.origin && url.pathname.startsWith("/posts/")) {
          paths.add(url.pathname.replace(/\/$/u, ""));
        }
      }
      return [...paths].sort();
    });
  const queryRetained = () => new URL(page.url()).searchParams.get("q") === categorySearchQuery;
  const samples = new Map();
  const visibleStatus = main.locator('h1, h2, h3, p, [role="status"], [role="alert"], [aria-live]');
  const observeResultCues = () =>
    visibleStatus.filter({ visible: true }).evaluateAll(nodes => {
      const labels = nodes.map(node => node.textContent.trim()).filter(label => label.length <= 90);
      const empty =
        /^(?:未找到|没有找到|没有|暂无|无).{0,14}(?:相关结果|搜索结果|匹配结果|条结果)[。！!]?$/u;
      const error = /(?:搜索|索引).{0,10}(?:失败|出错|暂不可用)/u;
      const loading = /^(?:搜索中|正在搜索|加载中|正在加载)(?:[.…]+)?$/u;
      const results = /^(?:搜索结果|相关结果|找到\s*\d+\s*条结果)/u;
      const suggestion = /^(?:推荐阅读|热门搜索|热门文章|搜索建议|最近搜索)/u;
      return {
        emptyResult: labels.some(label => empty.test(label)),
        searchError: labels.some(label => error.test(label)),
        loading: labels.some(label => loading.test(label)),
        namedResults: labels.some(label => results.test(label)),
        suggestions: labels.some(label => suggestion.test(label)),
      };
    });
  const declaredResultCount = value => {
    const normalized = value.trim().replace(/\s+/gu, " ");
    const chinese = /^(?:共找到|共|找到)?\s*(\d{1,6})\s*条(?:搜索)?结果[。.]?$/u;
    const english = /^(\d{1,6})\s+(?:search\s+)?results?[.]?$/iu;
    const chineseTimed = /^共找到\s*(\d{1,6})\s*条结果（\d+(?:\.\d+)?\s*ms）$/u;
    const englishTimed = /^(\d{1,6})\s+results?\s+\(\d+(?:\.\d+)?\s*ms\)$/iu;
    const shown = /^(?:已显示|显示)\s*\d{1,6}\s*[/／]\s*(\d{1,6})\s*条?$/u;
    const formats = [chinese, english, chineseTimed, englishTimed, shown];
    for (const format of formats) {
      const match = format.exec(normalized);
      if (match) return Number(match[1]);
    }
    return null;
  };
  const paginationName =
    /^(?:加载更多(?:结果)?|更多结果|下一页|Load more(?: results)?|Next page)$/iu;
  const namedPagination = main
    .getByRole("button", { name: paginationName })
    .or(main.getByRole("link", { name: paginationName }))
    .filter({ visible: true });
  const liveCandidates = main.locator(
    '[role="status"], [aria-live="polite"], [aria-live="assertive"]'
  );
  const observeSemanticCues = async () => {
    const liveTexts = await liveCandidates.filter({ visible: true }).allTextContents();
    const declared = liveTexts.map(declaredResultCount).filter(value => value !== null);
    const declaredTotals = [...new Set(declared)].sort((left, right) => left - right);
    const listShape = await resultLinks.evaluateAll(anchors => {
      const posts = anchors.filter(anchor => {
        const url = new URL(anchor.href);
        return url.origin === location.origin && url.pathname.startsWith("/posts/");
      });
      const lists = new Set();
      let linkedInLists = 0;
      for (const anchor of posts) {
        const list = anchor.closest('ol, ul, [role="list"]');
        if (list) {
          lists.add(list);
          linkedInLists++;
        }
      }
      return { articleAnchors: posts.length, linkedInLists, lists: lists.size };
    });
    return {
      statesRead: liveTexts.length,
      declaredTotals,
      namedPaginationControls: await namedPagination.count(),
      listShape,
    };
  };
  const observeResultList = async (state, stableSample) => {
    const visibleStatus = liveStatus.filter({ visible: true });
    const statusCount = await visibleStatus.count();
    const declaredTotal =
      statusCount === 1 ? declaredResultCount(await visibleStatus.innerText()) : null;
    const moreControls = await more.count();
    const moreVisible = await more.or(namedPagination).filter({ visible: true }).count();
    const emptyVisible = (await empty.filter({ visible: true }).count()) === 1;
    const cues = await observeResultCues();
    const explicitEmpty = emptyVisible || cues.emptyResult;
    const reliableScope = state.scope === "result_list" || state.scope === "public_result_group";
    const uiCompletenessConfirmed =
      stableSample &&
      state.queryRetained &&
      reliableScope &&
      moreControls <= 1 &&
      moreVisible === 0 &&
      !cues.loading &&
      !cues.searchError &&
      (declaredTotal === state.paths.length ||
        (declaredTotal === null && state.paths.length === 0 && explicitEmpty));
    return {
      statusCount,
      declaredTotal,
      moreControls,
      moreVisible,
      emptyVisible,
      explicitEmpty,
      uiCompletenessConfirmed,
    };
  };
  const observeResultState = async phase => {
    const read = async () => {
      if ((await list.count()) === 1) {
        const links = list.locator(linkSelector).filter({ visible: true });
        return {
          paths: await readVisiblePaths(links),
          scope: "result_list",
          queryRetained: queryRetained(),
        };
      }
      if (stableResultsArea && (await stableResultsArea.count()) === 1) {
        const links = stableResultsArea.locator(linkSelector).filter({ visible: true });
        const grouped = await readPublicSearchResults(links);
        const paths = (grouped.primaryPaths ?? []).map(post => post.replace(/\/$/u, ""));
        const distinctGroups = grouped.primaryPaths && new Set(paths).size === paths.length;
        if (distinctGroups || !grouped.paths.length) {
          return {
            paths: paths.sort(),
            scope: "public_result_group",
            queryRetained: queryRetained(),
          };
        }
      }
      return {
        paths: await readVisiblePaths(resultLinks),
        scope: "main_fallback",
        queryRetained: queryRetained(),
      };
    };
    await page.waitForTimeout(650);
    let state = await read();
    let consecutive = 1;
    for (let step = 0; step < 6 && consecutive < 3; step++) {
      await page.waitForTimeout(200);
      const next = await read();
      consecutive = JSON.stringify(state) === JSON.stringify(next) ? consecutive + 1 : 1;
      state = next;
    }
    const stableSample = consecutive === 3;
    const listStatus = await observeResultList(state, stableSample);
    if (stableSample && state.queryRetained) {
      samples.set(phase, { paths: new Set(state.paths), scope: state.scope, listStatus });
    }
    return {
      scope: state.scope,
      listStatus,
      cuesByRole: await observeSemanticCues(),
      visiblePostPaths: state.paths.length,
      mathWitness: state.paths.includes(categorySearchWitnesses.math),
      computerWitness: state.paths.includes(categorySearchWitnesses.computer),
      cues: await observeResultCues(),
      queryRetained: state.queryRetained,
      stableSample,
    };
  };
  const compareVisiblePaths = () => {
    const mathSample = samples.get("math");
    const computerSample = samples.get("computer");
    const bothSample = samples.get("both");
    if (!mathSample || !computerSample || !bothSample) return null;
    if (mathSample.scope !== computerSample.scope || mathSample.scope !== bothSample.scope) {
      return null;
    }
    const mathOnly = mathSample.paths;
    const computerOnly = computerSample.paths;
    const both = bothSample.paths;
    const union = new Set([...mathOnly, ...computerOnly]);
    return {
      scope: bothSample.scope,
      uiCompletenessConfirmed: [mathSample, computerSample, bothSample].every(
        sample => sample.listStatus.uiCompletenessConfirmed
      ),
      unionSize: union.size,
      shared: mathOnly.size + computerOnly.size - union.size,
      unionMissingFromBoth: [...union].filter(path => !both.has(path)).length,
      bothOutsideUnion: [...both].filter(path => !union.has(path)).length,
    };
  };
  await resultLinks
    .first()
    .waitFor({ timeout: 12000 })
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
    });
  const searched = await signal();
  const baselineArea = await publicResultContainer(main, namedPagination);
  if (baselineArea) {
    const areaLinks = baselineArea.locator(linkSelector).filter({ visible: true });
    const grouped = await readPublicSearchResults(areaLinks);
    const primary = grouped.primaryPaths?.map(post => post.replace(/\/$/u, ""));
    if (primary && new Set(primary).size === primary.length) {
      stableResultsArea = baselineArea;
    }
  }
  const baseline = await observeResultState("baseline");
  frames.push(await capture(page, "search_category_query"));
  const receipt = {
    query: categorySearchQuery,
    initial,
    searched,
    baseline,
    indexTraffic,
    opened: [],
  };
  if (!baseline.queryRetained || !baseline.stableSample || !baseline.visiblePostPaths) {
    return { status: "positive_baseline_not_observed", ...receipt };
  }

  const mathName = /^考研数学(?:\s*\d+)?$/u;
  const computerName = /^计算机408(?:\s*\d+)?$/u;
  const mathParent = main.getByRole("checkbox", { name: mathName }).filter({ visible: true });
  const computerParent = main
    .getByRole("checkbox", { name: computerName })
    .filter({ visible: true });
  const parents = [
    ["filters", /^(分类|筛选|分类筛选|Filters|Categories)$/u],
    ["exam", /^(?:(?:展开|收起)\s*)?硕士研究生招生考试(?:\s*\d+)?$/u],
  ];
  const expandKnownGroups = async () => {
    const opened = [];
    for (const [label, name] of parents) {
      const named = main.getByText(name).or(main.getByRole("button", { name }));
      const visible = disclosures.and(named).filter({ visible: true });
      if ((await visible.count()) !== 1) continue;
      const closed = await visible.evaluate(element =>
        element.tagName === "SUMMARY"
          ? element.parentElement?.open === false
          : element.getAttribute("aria-expanded") === "false"
      );
      if (closed) {
        await visible.press("Enter");
        opened.push(label);
      }
    }
    return opened;
  };
  if ((await mathParent.count()) === 0) {
    receipt.opened = await expandKnownGroups();
  }
  receipt.expanded = await signal();
  const mathLabels = main.getByText(mathName).filter({ visible: true });
  receipt.mathControl = await mathLabels.evaluateAll(labels => {
    return labels.slice(0, 8).map(label => {
      const nativeLabel = label.closest("label");
      const disclosure = label.closest("summary");
      const button = label.closest('button, [role="button"]');
      const row = label.closest('li, [role="treeitem"]');
      const input = nativeLabel?.control;
      const rowCheckbox = row?.querySelector('input[type="checkbox"], [role="checkbox"]');
      return {
        labelIsDisclosure: Boolean(disclosure),
        labelIsButton: Boolean(button),
        labelIsLink: Boolean(label.closest("a[href]")),
        hasTreeAncestor: Boolean(row),
        nativeLabelForCheckbox: input?.tagName === "INPUT" && input.type === "checkbox",
        ancestorHasCheckbox: Boolean(rowCheckbox),
        ancestorHasSelectButton: Boolean(row?.querySelector("button[aria-pressed]")),
      };
    });
  });
  const mathLeaf = /^真题(?:\s*\d+)?$/u;
  const computerLeaf = /^代码题(?:\s*\d+)?$/u;
  const branchFor = parent => parent.locator('xpath=ancestor::*[self::li or @role="treeitem"][1]');
  const expandLeafBranch = async (parent, row, leafName) => {
    const leaf = row.getByRole("checkbox", { name: leafName });
    const visible = leaf.filter({ visible: true });
    const parentCount = await parent.count();
    const branchCount = await row.count();
    const before = await visible.count();
    const receipt = { parentCount, branchCount, before, after: before, expanded: false };
    if (parentCount !== 1 || branchCount !== 1 || before !== 0) {
      return { receipt, visible };
    }
    const candidate =
      ':is(summary, button[aria-expanded], [role="button"][aria-expanded])' +
      ':not([role="checkbox"], input[type="checkbox"])';
    const disclosures = row
      .locator(`:scope > ${candidate}, :scope > :is(div, header) > ${candidate}`)
      .filter({ visible: true });
    receipt.disclosures = await disclosures.count();
    if (receipt.disclosures === 1 && queryRetained()) {
      const closed = await disclosures.evaluate(element =>
        element.tagName === "SUMMARY"
          ? element.parentElement?.open === false
          : element.getAttribute("aria-expanded") === "false"
      );
      if (closed) {
        await disclosures.press("Enter");
        receipt.expanded = true;
        try {
          await visible.first().waitFor({ timeout: 1500 });
        } catch (error) {
          if (error.name !== "TimeoutError") throw error;
        }
      }
    }
    receipt.after = await visible.count();
    return { receipt, visible };
  };
  const mathRow = branchFor(mathParent);
  const computerRow = branchFor(computerParent);
  const branchScope = {
    mathParents: await mathParent.count(),
    computerParents: await computerParent.count(),
    mathRows: await mathRow.count(),
    computerRows: await computerRow.count(),
    sharedRows: await mathRow.and(computerRow).count(),
  };
  const independentlyScoped =
    branchScope.mathParents === 1 &&
    branchScope.computerParents === 1 &&
    branchScope.mathRows === 1 &&
    branchScope.computerRows === 1 &&
    branchScope.sharedRows === 0;
  if (!independentlyScoped) {
    return { ...receipt, status: "category_leaf_parents_not_observed", branchScope };
  }
  const mathBranch = await expandLeafBranch(mathParent, mathRow, mathLeaf);
  const computerBranch = await expandLeafBranch(computerParent, computerRow, computerLeaf);
  const math = mathBranch.visible;
  const computer = computerBranch.visible;
  receipt.leafScope = {
    labels: { math: "真题", computer: "代码题" },
    parents: branchScope,
    math: mathBranch.receipt,
    computer: computerBranch.receipt,
    mathVisible: await math.count(),
    computerVisible: await computer.count(),
    sharedLeaves: await math.and(computer).count(),
  };
  frames.push(await capture(page, "search_category_expanded"));
  const scope = receipt.leafScope;
  if (
    scope.math.parentCount !== 1 ||
    scope.computer.parentCount !== 1 ||
    scope.math.branchCount !== 1 ||
    scope.computer.branchCount !== 1 ||
    scope.mathVisible !== 1 ||
    scope.computerVisible !== 1 ||
    scope.sharedLeaves !== 0 ||
    (await mathRow.and(computerRow).count()) !== 0
  ) {
    return { status: "category_leaves_not_observed", ...receipt };
  }
  const readCheckboxes = async locator => {
    const matches = await locator
      .evaluateAll(elements => {
        return elements.map(element => {
          const native = element instanceof HTMLInputElement && element.type === "checkbox";
          const raw = native ? String(element.checked) : element.getAttribute("aria-checked");
          const known = ["true", "false", "mixed"].find(state => state === raw);
          const state = native && element.indeterminate ? "mixed" : known;
          const ariaDisabled = Boolean(element.closest('[aria-disabled="true"]'));
          const disabled = element.matches(":disabled") || ariaDisabled;
          return {
            kind: native ? "native_checkbox" : "aria_checkbox",
            state: state ?? (raw === null ? "missing" : "invalid"),
            disabled,
          };
        });
      })
      .catch(() => null);
    const count = matches?.length ?? null;
    const control = count === 1 ? matches[0] : null;
    return { count, control };
  };
  const controls = async () => ({
    math: await readCheckboxes(math),
    computer: await readCheckboxes(computer),
  });
  const available = (reading, state) =>
    reading.control?.state === state && reading.control.disabled === false;
  const onSearch = () => {
    const route = new URL(page.url());
    return (
      route.origin === home.origin &&
      searchPagePaths.includes(route.pathname) &&
      route.searchParams.get("q") === categorySearchQuery
    );
  };
  const independent = async () => onSearch() && (await math.and(computer).count()) === 0;
  const sample = async phase => ({
    result: await observeResultState(phase),
    states: await controls(),
  });
  const ready = await controls();
  const stages = { ready };
  const report = status => ({ ...receipt, status, stages });
  if (!available(ready.math, "false") || !available(ready.computer, "false")) {
    return report("distinct_leaf_baseline_not_observed");
  }

  if (!(await independent())) return report("search_scope_changed");
  await math.press("Space");
  stages.math = await sample("math");
  frames.push(await capture(page, "search_category_selected"));
  if (!available(stages.math.states.math, "true") || !(await independent())) {
    return report("math_leaf_activation_unconfirmed");
  }

  await math.press("Space");
  stages.reset = await sample("baseline_restored");
  frames.push(await capture(page, "search_category_deselected"));
  const reset = stages.reset.states;
  if (!available(reset.math, "false") || !available(reset.computer, "false")) {
    return report("distinct_leaf_reset_not_observed");
  }

  if (!(await independent())) return report("search_scope_changed");
  await computer.press("Space");
  stages.computer = await sample("computer");
  frames.push(await capture(page, "search_category_computer_only"));
  const current = stages.computer.states;
  const otherIsClear = available(current.math, "false") || available(current.math, "mixed");
  if (!available(current.computer, "true") || !otherIsClear || !(await independent())) {
    return report("second_leaf_activation_not_available");
  }

  await math.press("Space");
  stages.both = await sample("both");
  frames.push(await capture(page, "search_category_both"));
  const after = stages.both.states;
  if (!available(after.math, "true") || !available(after.computer, "true")) {
    return report("two_leaf_activation_unconfirmed");
  }

  const canCompare =
    available(stages.math.states.math, "true") &&
    available(stages.math.states.computer, "false") &&
    available(stages.computer.states.math, "false") &&
    available(stages.computer.states.computer, "true");
  return {
    ...report("distinct_leaf_samples_observed"),
    comparison: canCompare ? compareVisiblePaths() : null,
  };
}

async function observePublicExplicitBlankSearch(page, frames) {
  const searchRoute = url => url.origin === home.origin && searchPagePaths.includes(url.pathname);
  const search = new URL("/search/", home);
  const input = page.locator(`main :is(${publicSearchInput})`).filter({ visible: true });
  const resultHrefs = [article.pathname, articleAlias.pathname, ...allowedArticles];
  const result = page
    .locator(resultHrefs.map(href => `main a[href="${href}"]`).join(", "))
    .filter({ visible: true })
    .first();
  const links = page
    .locator('header a[href]:not([download]):is(:not([target]), [target="_self"])')
    .filter({ visible: true });
  const queryState = value => {
    if (value === null) return "absent";
    if (value === "") return "empty";
    return value === searchHistoryQuery ? "seed" : "other";
  };
  const inspect = async () => {
    const readQuery = () => queryState(new URL(page.url()).searchParams.get("q"));
    if (readQuery() === "seed" || (await input.inputValue()) === searchHistoryQuery) {
      await result.waitFor({ timeout: 5000 }).catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
    }
    const [value, resultVisible] = await Promise.all([input.inputValue(), result.isVisible()]);
    return { query: readQuery(), input: queryState(value), resultVisible };
  };
  let step = "open_seed_search";
  let opened;
  let headerQuery;
  let returned;
  const linkCounts = {};
  const getUniqueLink = async (match, phase) => {
    let target;
    await expect
      .poll(
        async () => {
          const candidates = await links.evaluateAll(elements =>
            elements.map(element => ({
              href: element.href,
              attribute: element.getAttribute("href"),
            }))
          );
          const matches = candidates.filter(candidate => match(new URL(candidate.href)));
          linkCounts[phase] = { visible: candidates.length, eligible: matches.length };
          if (matches.length !== 1) return 0;
          const selector = `a[href=${JSON.stringify(matches[0].attribute)}]`;
          target = links.and(page.locator(selector));
          return target.count();
        },
        { timeout: 5000 }
      )
      .toBe(1);
    return target;
  };
  const isHomeSearchLink = url =>
    searchRoute(url) &&
    !url.hash &&
    (!url.search ||
      (url.searchParams.size === 1 && allowedSearchQueries.has(url.searchParams.get("q"))));

  try {
    const seeded = await page.goto(search.href, { waitUntil: "domcontentloaded" });
    if (!seeded?.ok()) return { status: "incomplete", step };
    step = "submit_seed_query";
    await input.fill(searchHistoryQuery);
    await input.press("Enter");
    await page.waitForURL(
      url => searchRoute(url) && url.searchParams.get("q") === searchHistoryQuery
    );
    step = "wait_for_seed_result";
    await result.waitFor();

    step = "open_explicit_blank";
    const blankUrl = new URL(search);
    blankUrl.searchParams.set("q", "");
    const opening = await page.goto(blankUrl.href, { waitUntil: "domcontentloaded" });
    if (!opening?.ok() || !searchRoute(new URL(page.url()))) {
      return { status: "incomplete", step };
    }
    opened = await inspect();
    step = "capture_explicit_blank";
    frames.push(await capture(page, "search_explicit_blank_opened"));

    step = "identify_home_link";
    const homeLink = await getUniqueLink(url => url.href === home.href, "home");
    step = "click_home_link";
    await homeLink.click();
    step = "wait_for_home_route";
    await page.waitForURL(home.href, { waitUntil: "domcontentloaded" });
    step = "wait_for_home_view";
    // The URL can change before the Search view is replaced.
    await input.waitFor({ state: "hidden" });
    await page.locator("main").getByRole("heading", { level: 1 }).first().waitFor();
    step = "identify_search_link";
    await getUniqueLink(isHomeSearchLink, "searchBeforeCapture");
    step = "capture_home";
    frames.push(await capture(page, "search_explicit_blank_home"));

    // Rebind the exact href after capture in case hydration updated the link.
    step = "identify_search_link_after_capture";
    const header = await getUniqueLink(isHomeSearchLink, "searchAfterCapture");
    const href = await header.evaluate(element => element.href);
    headerQuery = queryState(new URL(href).searchParams.get("q"));
    step = "click_search_link";
    await header.click();
    step = "wait_for_return_route";
    await page.waitForURL(searchRoute, { waitUntil: "domcontentloaded" });
    step = "inspect_return";
    returned = await inspect();
    step = "capture_return";
    frames.push(await capture(page, "search_explicit_blank_returned"));
    return { status: "observed", opened, headerQuery, returned, linkCounts };
  } catch (error) {
    return {
      status: "incomplete",
      step,
      error: error.name,
      opened,
      headerQuery,
      returned,
      linkCounts,
    };
  }
}

async function observePublicBlankSearchNavigation(page, input, target, frames) {
  const allowed = url => url.origin === home.origin && searchPagePaths.includes(url.pathname);
  const paths = searchPagePaths.flatMap(pathname => [pathname, new URL(pathname, home).href]);
  const links = page
    .locator(
      paths
        .map(
          pathname =>
            `header a[href="${pathname}"]:not([download]):is(:not([target]), [target="_self"])`
        )
        .join(", ")
    )
    .filter({ visible: true });
  const visibleLinks = await links.count();
  if (visibleLinks !== 1) return { status: "blank_link_not_observed", visibleLinks };

  const before = new URL(page.url());
  if (
    !allowed(before) ||
    before.searchParams.get("q") !== searchHistoryQuery ||
    (await input.inputValue()) !== searchHistoryQuery ||
    !(await target.isVisible())
  ) {
    return { status: "starting_query_not_observed", visibleLinks };
  }
  const link = links.first();
  await link.click();
  const blankRoute = await page
    .waitForURL(url => allowed(url) && !url.search && !url.hash, { timeout: 5000 })
    .then(() => true)
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
      return false;
    });
  if (!blankRoute) return { status: "incomplete", step: "open_blank_search", visibleLinks };

  await input.waitFor();
  await page
    .waitForFunction(
      selector => [...document.querySelectorAll(selector)].some(element => element.value === ""),
      `main :is(${publicSearchInput})`,
      { timeout: 1500 }
    )
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
    });
  const blank = {
    inputEmpty: (await input.inputValue()) === "",
    retainedQuery: (await input.inputValue()) === searchHistoryQuery,
    resultVisible: await target.isVisible(),
  };
  frames.push(await capture(page, "search_history_blank_entry"));

  await page.goBack({ waitUntil: "domcontentloaded" });
  const returned = await page
    .waitForURL(url => allowed(url) && url.searchParams.get("q") === searchHistoryQuery, {
      timeout: 5000,
    })
    .then(() => true)
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
      return false;
    });
  if (!returned) return { status: "incomplete", step: "return_to_query", visibleLinks, blank };

  const resultRestored = await target
    .waitFor({ timeout: 5000 })
    .then(() => true)
    .catch(error => {
      if (error.name !== "TimeoutError") throw error;
      return false;
    });
  const inputRestored = (await input.inputValue()) === searchHistoryQuery;
  frames.push(await capture(page, "search_history_blank_back"));
  return {
    status: inputRestored && resultRestored ? "blank_link_observed" : "incomplete",
    step: "verify_restored_query",
    visibleLinks,
    blank,
    inputRestored,
    resultRestored,
  };
}

async function observePublicBlankFilterRetry(page, frames) {
  const search = new URL("/search/", home);
  const input = page.locator("main").locator(publicSearchInput).filter({ visible: true });
  const readTrace = () =>
    page.evaluate(() => {
      const trace = JSON.parse(document.documentElement.dataset.folioReferenceSearchRetry ?? "{}");
      const ids = values =>
        Array.isArray(values) ? values.slice(0, 8).filter(Number.isSafeInteger) : [];
      return {
        initializationIds: ids(trace.initializations),
        failedIds: ids(trace.failures),
        filterReadIds: ids(trace.filterReads),
        manualRetryIds: ids(trace.manualRetryIds),
        searchCount: Array.isArray(trace.searches) ? trace.searches.length : 0,
      };
    });
  const waitForTrace = (field, count) =>
    page
      .waitForFunction(
        ({ field, count }) =>
          JSON.parse(document.documentElement.dataset.folioReferenceSearchRetry ?? "{}")[field]
            ?.length > count,
        { field, count },
        { timeout: 2000 }
      )
      .catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
  const readInput = async () => ({
    inputEmpty: (await input.inputValue()) === "",
    urlHasQuery: new URL(page.url()).searchParams.has("q"),
  });
  const response = await page.goto(search.href, { waitUntil: "domcontentloaded" });
  if (!response?.ok()) return { status: "search_unavailable" };
  await input.waitFor();
  await page.evaluate(() => {
    globalThis.folioReferenceBlankFailureReleased = true;
    document.dispatchEvent(new Event("folio-reference-release-init-failure"));
  });
  const capturePhase = async phase => {
    const frame = await capture(page, phase);
    const layout = await page.evaluate(measureSearchRetryLayout, {
      resultTitle: searchRetryTitle,
      phase: phase.replace("search_retry_blank_", ""),
    });
    frames.push({ ...frame, layout });
  };
  await waitForTrace("failures", 0);
  const before = { ...(await readTrace()), ...(await readInput()) };
  await capturePhase("search_retry_blank_before_enter");

  const retry = before.failedIds.some(id => before.initializationIds.includes(id));
  if (retry) {
    await page.evaluate(() => {
      globalThis.folioReferenceBlankRetryEligible = true;
    });
  }
  await input.press("Enter");
  await (retry
    ? waitForTrace("filterReads", before.filterReadIds.length)
    : waitForTrace("initializations", before.initializationIds.length));

  const after = { ...(await readTrace()), ...(await readInput()) };
  const option = page.locator("main").getByText("fixture-note", { exact: true });
  const optionVisible = (await option.filter({ visible: true }).count()) > 0;
  const recoveredInventory = after.filterReadIds.some(
    id =>
      after.initializationIds.includes(id) &&
      after.manualRetryIds.includes(id) &&
      !before.initializationIds.includes(id) &&
      !after.failedIds.includes(id)
  );
  let status = "initialization_not_observed";
  if (retry) {
    const stillBlank =
      before.inputEmpty && after.inputEmpty && !before.urlHasQuery && !after.urlHasQuery;
    const noSearch = before.searchCount === 0 && after.searchCount === 0;
    status =
      recoveredInventory && stillBlank && noSearch
        ? "blank_inventory_recovered"
        : "blank_recovery_not_observed";
  } else if (before.initializationIds.length) {
    status = "initial_failure_not_observed";
  } else if (after.initializationIds.length) {
    status = "first_initialization_after_enter";
  }
  await capturePhase("search_retry_blank_after_enter");

  const namedClear = page
    .locator("main form")
    .filter({ has: page.locator(publicSearchInput) })
    .getByRole("button", { name: /^(?:Clear(?: search)?|清空(?:搜索)?|清除(?:搜索)?)$/i })
    .filter({ visible: true });
  const waitForQuery = query =>
    page
      .waitForURL(url => url.searchParams.get("q") === query, { timeout: 2000 })
      .catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
  await input.fill(searchRetryQuery);
  await input.press("Enter");
  await waitForQuery(searchRetryQuery);
  const beforeClear = {
    ...(await readInput()),
    inputMatchesQuery: (await input.inputValue()) === searchRetryQuery,
    urlMatchesQuery: new URL(page.url()).searchParams.get("q") === searchRetryQuery,
    namedClearButtons: await namedClear.count(),
  };
  await capturePhase("search_retry_blank_keyword");

  const clearAction = beforeClear.namedClearButtons === 1 ? "named_button" : "escape";
  if (clearAction === "named_button") await namedClear.click();
  else await input.press("Escape");
  await waitForQuery(null);
  const afterClear = {
    ...(await readInput()),
    inputFocused: await input.evaluate(element => element === document.activeElement),
    namedClearButtons: await namedClear.count(),
  };
  await capturePhase("search_retry_blank_cleared");
  return {
    status,
    before,
    after,
    optionVisible,
    clearObservation: { beforeClear, clearAction, afterClear },
  };
}

async function observePublicSearchRetry(page, frames) {
  const search = new URL("/search/", home);
  const main = page.locator("main");
  const input = main.locator(publicSearchInput).filter({ visible: true });
  const result = main.getByText(searchRetryTitle, { exact: true });
  const stateArgs = {
    selector: publicSearchInput,
    query: searchRetryQuery,
    title: searchRetryTitle,
  };
  const inspect = () => page.evaluate(readPublicSearchRetryState, stateArgs);
  const captureRetry = async phase => {
    const frame = await capture(page, phase);
    const layout = await page.evaluate(measureSearchRetryLayout, {
      resultTitle: searchRetryTitle,
      phase: phase.replace("search_retry_", ""),
    });
    frames.push({ ...frame, layout });
  };
  const readTrace = () =>
    page.evaluate(() => {
      const trace = JSON.parse(document.documentElement.dataset.folioReferenceSearchRetry ?? "{}");
      const ids = values =>
        Array.isArray(values) ? values.slice(0, 8).filter(Number.isSafeInteger) : [];
      return {
        initializationIds: ids(trace.initializations),
        failedIds: ids(trace.failures),
        filterReadIds: ids(trace.filterReads),
        searches: Array.isArray(trace.searches)
          ? trace.searches
              .slice(0, 8)
              .filter(entry => Number.isSafeInteger(entry?.id))
              .map(entry => ({ id: entry.id, sameQuery: entry.sameQuery === true }))
          : [],
      };
    });
  let step = "open_search";
  try {
    const response = await page.goto(search.href, { waitUntil: "domcontentloaded" });
    if (!response?.ok()) return { status: "search_unavailable" };
    step = "fill_initial_query";
    await input.fill(searchRetryQuery);
    step = "submit_initial_query";
    await input.press("Enter");
    step = "wait_for_first_initialization";
    await page.waitForFunction(
      () =>
        JSON.parse(document.documentElement.dataset.folioReferenceSearchRetry ?? "{}")
          .initializations?.length > 0
    );
    step = "observe_loading_status";
    await page
      .waitForFunction(
        readPublicSearchRetryState,
        { ...stateArgs, phase: "loading" },
        { timeout: 3000 }
      )
      .catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
    const initial = await inspect();
    await captureRetry("search_retry_initializing");

    step = "release_first_initialization_failure";
    await page.evaluate(() =>
      document.dispatchEvent(new Event("folio-reference-release-init-failure"))
    );
    await page.waitForFunction(
      () =>
        JSON.parse(document.documentElement.dataset.folioReferenceSearchRetry ?? "{}").failures
          ?.length > 0
    );
    step = "observe_unavailable_status";
    await page
      .waitForFunction(
        readPublicSearchRetryState,
        { ...stateArgs, phase: "unavailable" },
        { timeout: 3000 }
      )
      .catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
    const failure = await inspect();
    const beforeRetry = await readTrace();
    await captureRetry("search_retry_unavailable");

    step = "retry_the_same_query";
    await input.press("Enter");
    await result.waitFor();
    const retry = await inspect();
    const afterRetry = await readTrace();
    await captureRetry("search_retry_recovered");
    const initialFailureObserved =
      initial.queryRetained &&
      initial.searching &&
      !initial.unavailable &&
      !initial.resultVisible &&
      failure.queryRetained &&
      failure.unavailable &&
      !failure.searching &&
      !failure.resultVisible &&
      beforeRetry.failedIds.length > 0 &&
      beforeRetry.searches.length === 0;
    const manualRecoveryObserved =
      retry.queryRetained &&
      retry.resultVisible &&
      !retry.unavailable &&
      afterRetry.searches.some(
        ({ id, sameQuery }) =>
          sameQuery &&
          afterRetry.initializationIds.includes(id) &&
          !beforeRetry.initializationIds.includes(id) &&
          !afterRetry.failedIds.includes(id)
      );
    return {
      status: initialFailureObserved && manualRecoveryObserved ? "observed" : "retry_unverified",
      initial,
      failure,
      retry,
      beforeRetry,
      afterRetry,
    };
  } catch (error) {
    return {
      status: "incomplete",
      step,
      error: error.name,
      trace: await readTrace().catch(() => null),
      state: await inspect().catch(() => null),
    };
  }
}

async function observePublicSearchIme(page, frames) {
  await page.goto(new URL("/search/", home).href, { waitUntil: "domcontentloaded" });
  const main = page.locator("main");
  const input = main.locator('input:is([type="search"], [name="q"])').filter({ visible: true });
  const hrefs = [article.pathname, articleAlias.pathname, ...allowedArticles];
  const target = main
    .locator(hrefs.map(href => `a[href="${href}"]`).join(", "))
    .filter({ visible: true })
    .first();
  await input.evaluate(element => {
    const events = [];
    for (const type of ["compositionstart", "compositionend", "input"]) {
      element.addEventListener(type, event => {
        if (events.length >= 12) return;
        const composing = event instanceof InputEvent ? event.isComposing : null;
        events.push({ type, trusted: event.isTrusted, composing });
        element.dataset.fixtureImeObservation = JSON.stringify(events);
      });
    }
  });
  const queryKind = value => {
    if (!value) return "empty";
    if (value === searchImeDraft) return "preedit";
    if (value === searchHistoryQuery) return "final";
    return "other";
  };
  const inspect = async () => ({
    query: queryKind(new URL(page.url()).searchParams.get("q")),
    input: queryKind(await input.inputValue()),
    selectedResultVisible: await target.isVisible(),
  });

  await input.click();
  const before = await inspect();
  frames.push(await capture(page, "search_ime_initial"));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.imeSetComposition", {
    text: searchImeDraft,
    selectionStart: searchImeDraft.length,
    selectionEnd: searchImeDraft.length,
  });
  // Keep the composition open for a bounded observation of the live debounce.
  const preeditObservationMs = 850;
  await page.waitForTimeout(preeditObservationMs);
  const composing = await inspect();
  frames.push(await capture(page, "search_ime_composing"));

  await cdp.send("Input.insertText", { text: searchHistoryQuery });
  try {
    await target.waitFor({ timeout: 8000 });
  } catch (error) {
    if (error.name !== "TimeoutError") throw error;
  }
  const committed = await inspect();
  frames.push(await capture(page, "search_ime_committed"));
  const events = await input.evaluate(element => {
    const kinds = new Set(["compositionstart", "compositionend", "input"]);
    const rows = JSON.parse(element.dataset.fixtureImeObservation ?? "[]");
    if (!Array.isArray(rows)) return [];
    return rows
      .slice(0, 12)
      .filter(row => kinds.has(row?.type))
      .map(row => ({
        type: row.type,
        trusted: row.trusted === true,
        composing: typeof row.composing === "boolean" ? row.composing : null,
      }));
  });
  return {
    status: committed.selectedResultVisible ? "observed" : "selected_result_unverified",
    preeditObservationMs,
    before,
    composing,
    committed,
    events,
  };
}

async function observeHomeNavigation(browser, dimensions, requestedTheme) {
  const context = await newViewportContext(browser, dimensions);
  const frames = [];
  const documentReceipts = [];
  const searchOrderAssets = searchOrder ? [] : undefined;
  let step = "open_home";
  let selectedTheme;
  let latestTarget;
  let categoryTabs;
  let categoryFocus;
  try {
    await routeReadOnly(context, documentReceipts, undefined, searchOrderAssets);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(home.href, { waitUntil: "domcontentloaded", timeout: 15000 });
    if (!response?.ok() || page.url() !== home.href) {
      return { status: "home_unavailable", dimensions, requestedTheme, documentReceipts };
    }
    const main = page.locator("main");
    const homeHeading = main.getByRole("heading", { level: 1 }).filter({ visible: true }).first();
    await homeHeading.waitFor();
    if (requestedTheme === "dark") {
      step = "select_home_dark_palette";
      selectedTheme = await selectDarkTheme(page);
      if (selectedTheme !== "dark_selected") {
        return { status: "dark_palette_unverified", dimensions, requestedTheme, selectedTheme };
      }
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    }

    if (observeHomeCards) {
      step = "activate_home_category_card";
      const receipt = await observeHomeCategoryCards(
        page,
        main,
        homeHeading,
        frames,
        documentReceipts
      );
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchOrder) {
      step = "observe_public_search_response_order";
      const receipt = await observePublicSearchOrder(page, frames, searchOrderAssets);
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchRetry) {
      step = "observe_public_search_initialization_retry";
      const receipt = await (searchRetryBlank
        ? observePublicBlankFilterRetry(page, frames)
        : observePublicSearchRetry(page, frames));
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchIme) {
      step = "observe_public_search_composition";
      const receipt = await observePublicSearchIme(page, frames);
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchExcerpt) {
      step = "observe_public_search_excerpt";
      const receipt = await observePublicSearchExcerpt(page, frames);
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchCategoryTree) {
      step = "observe_public_search_category_tree";
      const receipt = await observePublicSearchCategoryTree(page, frames);
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (searchBlankEntry) {
      step = "observe_explicit_blank_search_entry";
      const receipt = await observePublicExplicitBlankSearch(page, frames);
      return { ...receipt, dimensions, requestedTheme, frames, documentReceipts };
    }

    if (observeSearch) {
      step = "open_search_with_shortcut";
      frames.push(await capture(page, "search_shortcut_home"));
      if (searchPaginationBack) {
        const target = new URL("/search/", home);
        target.searchParams.set("q", categorySearchQuery);
        await page.goto(target.href, { waitUntil: "load", timeout: 12000 });
      } else {
        await page.keyboard.press("Control+k");
        await page.waitForURL(
          url => url.origin === home.origin && searchPagePaths.includes(url.pathname)
        );
      }
      const input = main.locator('input:is([type="search"], [name="q"])').filter({ visible: true });
      await input.waitFor();
      if (searchHistory || searchDeparture) {
        step = "find_public_search_result";
        const resultHrefs = [article.pathname, articleAlias.pathname, ...allowedArticles];
        const allowedResult = resultHrefs.map(href => `a[href="${href}"]`).join(", ");
        const target = main
          .locator(`:is(${allowedResult}):not([download]):is(:not([target]), [target="_self"])`)
          .filter({ visible: true })
          .first();
        const indexRequests = { responses: 0, failed: 0 };
        const isSearchAsset = request => {
          const url = new URL(request.url());
          return url.origin === home.origin && url.pathname.includes("/pagefind/");
        };
        page.on("response", response => {
          if (!isSearchAsset(response.request())) return;
          indexRequests.responses++;
          if (response.status() >= 400) indexRequests.failed++;
        });
        page.on("requestfailed", request => {
          if (isSearchAsset(request)) indexRequests.failed++;
        });

        const attempts = [];
        for (const entry of ["shortcut", "direct"]) {
          try {
            if (entry === "direct") {
              step = "reopen_public_search_document";
              await page.goto(new URL("/search/", home).href, {
                waitUntil: "domcontentloaded",
                timeout: 12000,
              });
            }
            step = "submit_public_history_query";
            await input.fill(searchHistoryQuery);
            await input.press("Enter");
            step = "wait_for_public_history_result";
            await target.waitFor({ timeout: 12000 });
            attempts.push({ entry, status: "result_visible", indexRequests: { ...indexRequests } });
            break;
          } catch (error) {
            if (error.name !== "TimeoutError") throw error;
            const matchingQuery = new URL(page.url()).searchParams.get("q") === searchHistoryQuery;
            attempts.push({
              entry,
              status: step,
              urlMatchesQuery: matchingQuery,
              indexRequests: { ...indexRequests },
            });
          }
        }
        const beforeMatchesQuery = new URL(page.url()).searchParams.get("q") === searchHistoryQuery;
        if (attempts.at(-1).status !== "result_visible") {
          return {
            status: "incomplete",
            step,
            dimensions,
            requestedTheme,
            attempts,
            frames,
            documentReceipts,
          };
        }
        if (searchDeparture) {
          step = "observe_public_search_departure";
          const publicDeparture = await observePublicSearchDeparture(page, input, target, frames);
          return {
            ...publicDeparture,
            attempts,
            dimensions,
            requestedTheme,
            frames,
            documentReceipts,
          };
        }
        frames.push(await capture(page, "search_history_results"));
        const blankNavigation = await observePublicBlankSearchNavigation(
          page,
          input,
          target,
          frames
        );
        if (blankNavigation.status === "incomplete") {
          return {
            status: "incomplete",
            step: "return_from_public_blank_search",
            beforeMatchesQuery,
            attempts,
            blankNavigation,
            dimensions,
            requestedTheme,
            frames,
            documentReceipts,
          };
        }

        step = "open_public_history_result";
        await target.click();
        await page.waitForURL(url => allowedArticles.includes(url.href));
        await main.getByRole("heading", { level: 1 }).filter({ visible: true }).first().waitFor();
        frames.push(await capture(page, "search_history_article"));

        step = "return_to_public_search";
        await page.goBack({ waitUntil: "domcontentloaded" });
        await page.waitForURL(
          url => url.origin === home.origin && searchPagePaths.includes(url.pathname)
        );
        await input.waitFor();
        let resultRestored = true;
        try {
          await target.waitFor({ timeout: 5000 });
        } catch (error) {
          if (error.name !== "TimeoutError") throw error;
          resultRestored = false;
        }
        const after = {
          urlMatchesQuery: new URL(page.url()).searchParams.get("q") === searchHistoryQuery,
          inputMatchesQuery: (await input.inputValue()) === searchHistoryQuery,
          resultRestored,
        };
        frames.push(await capture(page, "search_history_returned"));
        return {
          status: "observed",
          beforeMatchesQuery,
          attempts,
          after,
          blankNavigation,
          dimensions,
          requestedTheme,
          frames,
          documentReceipts,
        };
      }
      if (searchPagination) {
        step = "fill_public_search_query";
        const moreName = /^(?:加载更多|显示更多|查看更多)(?:结果)?$|^Load more$/i;
        const more = main.getByRole("button", { name: moreName, includeHidden: true });
        const resultArea = more.locator(
          "xpath=ancestor::*[self::main or ancestor::main][.//a[contains(@href, '/posts/')]][1]"
        );
        const results = resultArea.locator('a[href*="/posts/"]').filter({ visible: true });
        const indexRequests = { responses: 0, failed: 0 };
        const isSearchAsset = request => {
          const url = new URL(request.url());
          return url.origin === home.origin && url.pathname.includes("/pagefind/");
        };
        page.on("response", response => {
          if (!isSearchAsset(response.request())) return;
          indexRequests.responses++;
          if (response.status() >= 400) indexRequests.failed++;
        });
        page.on("requestfailed", request => {
          if (isSearchAsset(request)) indexRequests.failed++;
        });
        const readResults = (scopedResults = results) => readPublicSearchResults(scopedResults);
        const summarize = paths => paths && { count: paths.length, unique: new Set(paths).size };
        const queryMatches = async query => {
          const urlQuery = new URL(page.url()).searchParams.get("q");
          return urlQuery === query && (await input.inputValue()) === query;
        };
        if (searchPaginationFinal) {
          const queries = searchTopicPaginationFinal ? searchTopicQueries : [categorySearchQuery];
          const directQuery = searchCategoryPaginationDirect || searchTopicPaginationFinal;
          const maxActivations = 7;
          const visibleMore = more.filter({ visible: true });
          const attempts = [];
          for (const [index, query] of queries.entries()) {
            step = "prepare_public_final_page_query";
            if (directQuery) {
              const target = new URL("/search/", home);
              target.searchParams.set("q", query);
              try {
                await page.goto(target.href, {
                  waitUntil: "load",
                  timeout: 12000,
                });
              } catch {
                attempts.push({ queryIndex: index, status: "search_navigation_unavailable" });
                continue;
              }
            }
            if (!directQuery) {
              try {
                await input.fill(query, { timeout: 5000 });
                await input.press("Enter", { timeout: 5000 });
              } catch {
                attempts.push({ queryIndex: index, status: "search_input_unavailable" });
                continue;
              }
            }
            const initialTimeout = 12000;
            let initialStatus = "pager_unavailable";
            try {
              await visibleMore.waitFor({ timeout: initialTimeout });
              initialStatus = "initial_results_unavailable";
              await results.first().waitFor({ timeout: initialTimeout });
            } catch {
              const attempt = { queryIndex: index, status: initialStatus };
              if (directQuery) {
                attempt.urlMatchesQuery = new URL(page.url()).searchParams.get("q") === query;
                attempt.visiblePagerCount = await visibleMore.count();
              }
              attempts.push(attempt);
              continue;
            }

            const beforeMatchesQuery = await queryMatches(query);
            if (!beforeMatchesQuery) {
              attempts.push({ queryIndex: index, status: "initial_query_unverified" });
              continue;
            }
            step = "tab_to_public_final_page_control";
            await input.click();
            let tabs;
            for (let number = 1; number <= 96; number++) {
              await page.keyboard.press("Tab");
              if (await visibleMore.evaluate(node => node === document.activeElement)) {
                tabs = number;
                break;
              }
            }
            if (tabs === undefined) {
              attempts.push({ queryIndex: index, status: "tab_limit" });
              continue;
            }

            const containerPath = await resultArea.evaluate(element => {
              const parts = [];
              for (let node = element; node.localName !== "main"; node = node.parentElement) {
                const siblings = Array.from(node.parentElement.children).filter(
                  sibling => sibling.localName === node.localName
                );
                parts.unshift(`${node.localName}:nth-of-type(${siblings.indexOf(node) + 1})`);
              }
              return parts.join(" > ");
            });
            const container = containerPath ? main.locator(`:scope > ${containerPath}`) : main;
            const terminalResults = container
              .locator('a[href*="/posts/"]')
              .filter({ visible: true });
            let previous = await readResults(terminalResults);
            const reportedTotal = await main.evaluate(element => {
              const status = element.querySelector("#folio-search-status, [role='status']");
              const match = status?.textContent?.match(/([\d,，]+)\s*(?:条|results?\b)/i);
              const count = match ? Number(match[1].replace(/[,，]/g, "")) : null;
              return Number.isSafeInteger(count) && count > 0 ? count : null;
            });
            if (
              !searchCategoryPaginationFinal &&
              reportedTotal !== null &&
              previous.primaryPaths &&
              reportedTotal > previous.primaryPaths.length + maxActivations * 10
            ) {
              attempts.push({
                queryIndex: index,
                status: "above_activation_budget",
                reportedTotal,
              });
              continue;
            }
            let status = "activation_limit";
            const steps = [];
            for (let activations = 1; activations <= maxActivations; activations++) {
              step = "activate_public_final_page_control";
              if (!previous.primaryPaths?.length) {
                status = "primary_group_unverified";
                break;
              }
              if (!(await visibleMore.isVisible())) {
                status = "pager_unavailable_before_activation";
                break;
              }
              const focus = await visibleMore.evaluate(node => ({
                active: node === document.activeElement,
                visible: node.matches(":focus-visible"),
                available:
                  !node.hasAttribute("disabled") && node.getAttribute("aria-disabled") !== "true",
              }));
              if (!focus.active || !focus.visible) {
                status = "pager_focus_unverified";
                break;
              }
              if (!focus.available) {
                status = "pager_disabled_before_activation";
                break;
              }
              const beforeFrame = await capture(page, "search_pagination_final_before");
              await page.keyboard.press("Enter");
              const before = summarize(previous.primaryPaths);
              const deadline = Date.now() + 12000;
              let next, after, orderPreserved, pagerVisible;
              do {
                next = await readResults(terminalResults);
                after = summarize(next.primaryPaths);
                orderPreserved = previous.primaryPaths.every(
                  (path, position) => next.primaryPaths?.[position] === path
                );
                pagerVisible = await visibleMore.isVisible();
                if (after?.count > before.count && after.count === after.unique && orderPreserved) {
                  break;
                }
                if (Date.now() >= deadline) break;
                await new Promise(resolve => setTimeout(resolve, 200));
              } while (true);
              const afterMatchesQuery = await queryMatches(query);
              steps.push({
                before: before.count,
                after: after?.count ?? null,
                pagerVisible,
                orderPreserved,
                afterRawLinks: next.paths.length,
                afterMatchesQuery,
              });
              if (!afterMatchesQuery) {
                status = "paged_query_unverified";
                break;
              }
              if (
                !after ||
                after.count <= before.count ||
                after.count !== after.unique ||
                !orderPreserved
              ) {
                status = "primary_growth_unverified";
                break;
              }
              const bounded =
                searchCategoryPaginationFinal && pagerVisible && activations === maxActivations;
              if (pagerVisible && !bounded) {
                previous = next;
                continue;
              }

              const reportedTotalDiffers =
                reportedTotal !== null &&
                (searchTopicPaginationFinal
                  ? reportedTotal < after.count
                  : reportedTotal !== after.count);
              if (!bounded && reportedTotalDiffers) {
                status = "reported_total_unconfirmed";
                break;
              }
              const firstNewPath = next.primaryPaths[previous.primaryPaths.length];
              const activeRegionAfter = await main.evaluate((element, newPath) => {
                const active = document.activeElement;
                if (active === document.body) return "body";
                if (
                  active instanceof HTMLAnchorElement &&
                  element.contains(active) &&
                  active.origin === location.origin &&
                  active.pathname.startsWith("/posts/")
                ) {
                  return active.pathname === newPath ? "first_new_result_path" : "post_link";
                }
                return "other";
              }, firstNewPath);
              const afterPhase = bounded
                ? "search_pagination_bounded_after"
                : "search_pagination_final_after";
              const afterFrame = await capture(page, afterPhase);
              const stillVisible = await visibleMore.isVisible();
              if (bounded) {
                const focused =
                  stillVisible &&
                  (await visibleMore.evaluate(
                    node => node === document.activeElement && node.matches(":focus-visible")
                  ));
                if (!focused || !(await queryMatches(query))) {
                  status = "bounded_readback_unverified";
                  break;
                }
                beforeFrame.phase = "search_pagination_bounded_before";
              } else if (stillVisible) {
                previous = next;
                continue;
              }
              frames.push(beforeFrame, afterFrame);
              let appendedViewport;
              if (searchCategoryPaginationDirect || searchTopicPaginationFinal) {
                const measureLink = scroll =>
                  terminalResults.evaluateAll(
                    (links, { resultPath, scroll }) => {
                      const link = links.find(anchor => {
                        const url = new URL(anchor.href);
                        return url.origin === location.origin && url.pathname === resultPath;
                      });
                      if (!link) return { matched: false, inViewport: false, exposed: false };
                      if (scroll) {
                        link.scrollIntoView({
                          block: "center",
                          inline: "nearest",
                          behavior: "instant",
                        });
                      }
                      const rect = link.getBoundingClientRect();
                      const left = Math.max(rect.left, 0);
                      const right = Math.min(rect.right, innerWidth);
                      const top = Math.max(rect.top, 0);
                      const bottom = Math.min(rect.bottom, innerHeight);
                      const inViewport = left < right && top < bottom;
                      const hit = inViewport
                        ? document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
                        : null;
                      return { matched: true, inViewport, exposed: link.contains(hit) };
                    },
                    { resultPath: firstNewPath, scroll }
                  );

                const afterKey = await measureLink(false);
                await measureLink(true);
                const detail = await capture(page, "search_pagination_appended_viewport");
                const afterScroll = await measureLink(false);
                appendedViewport = {
                  afterKey,
                  afterScroll,
                  ...(searchTopicPaginationFinal
                    ? { afterScrollMatchesQuery: await queryMatches(query) }
                    : {}),
                };
                frames.push(detail);
              }
              return {
                status: bounded ? "bounded" : "observed",
                dimensions,
                requestedTheme,
                before,
                after,
                rawLinks: { before: summarize(previous.paths), after: summarize(next.paths) },
                orderPreserved,
                keyboard: {
                  tabs,
                  focusVisible: focus.visible,
                  pagerVisibleAfter: stillVisible,
                  activeRegionAfter: bounded ? "load_more" : activeRegionAfter,
                  activations,
                  queryIndex: index,
                  reportedTotal,
                },
                query,
                beforeMatchesQuery,
                afterMatchesQuery,
                steps,
                ...(searchCategoryPaginationDirect
                  ? { entryMethod: "direct_query", appendedViewport }
                  : searchTopicPaginationFinal
                    ? { entryMethod: "topic_direct_query", appendedViewport }
                    : {}),
                frames,
                documentReceipts,
              };
            }
            attempts.push({
              queryIndex: index,
              status,
              tabs,
              rawLinks: previous.paths.length,
              reportedTotal,
              steps,
              beforeMatchesQuery,
            });
          }
          return {
            status: "incomplete",
            dimensions,
            requestedTheme,
            step,
            diagnostics: { attempts },
            frames,
            documentReceipts,
          };
        }
        await page.waitForLoadState("load");
        const query = searchCategoryPagination ? categorySearchQuery : "计算机";
        if (!searchPaginationBack) {
          await input.fill(query);
          await input.press("Enter");
        }

        step = "await_public_initial_results";
        try {
          await more.waitFor();
          await results.first().waitFor();
        } catch {
          const diagnostics = await main.evaluate(element => ({
            hasResultList: Boolean(element.querySelector("#folio-search-results")),
            publicPostLinks: element.querySelectorAll('a[href*="/posts/"]').length,
            queryInUrl: new URL(location.href).searchParams.has("q"),
          }));
          return {
            status: "incomplete",
            dimensions,
            requestedTheme,
            step,
            diagnostics: { ...diagnostics, indexRequests },
            frames,
            documentReceipts,
          };
        }
        const beforeMatchesQuery = searchCategoryPagination && (await queryMatches(query));
        const initial = await readResults();
        const before = summarize(initial.primaryPaths);
        const visibleMore = more.filter({ visible: true });
        let keyboard;
        if (searchPaginationKeyboard) {
          step = "tab_to_public_search_pagination";
          await input.click();
          for (let tabs = 1; tabs <= 96; tabs++) {
            await page.keyboard.press("Tab");
            const focus = await visibleMore.evaluate(element => ({
              focused: element === document.activeElement,
              focusVisible: element.matches(":focus-visible"),
            }));
            if (focus.focused) {
              keyboard = { tabs, focusVisible: focus.focusVisible };
              break;
            }
          }
          if (!keyboard) {
            return {
              status: "incomplete",
              dimensions,
              requestedTheme,
              step,
              diagnostics: { tabLimit: 96 },
              frames,
              documentReceipts,
            };
          }
        }
        frames.push(await capture(page, "search_pagination_before"));

        step = "load_more_public_search_results";
        if (searchPaginationKeyboard) {
          await page.keyboard.press("Enter");
        } else {
          await visibleMore.click();
        }
        await results.nth(initial.paths.length).waitFor();
        const loaded = await readResults();
        const after = summarize(loaded.primaryPaths);
        const orderPreserved = Boolean(
          initial.primaryPaths?.every((path, index) => loaded.primaryPaths?.[index] === path)
        );
        const rawLinks = { before: summarize(initial.paths), after: summarize(loaded.paths) };
        if (keyboard) {
          keyboard.pagerVisibleAfter = await visibleMore.isVisible();
          const pagerFocused =
            keyboard.pagerVisibleAfter &&
            (await visibleMore.evaluate(element => element === document.activeElement));
          keyboard.activeRegionAfter = pagerFocused
            ? "load_more"
            : await main.evaluate(element => {
                const active = document.activeElement;
                if (active === document.body) return "body";
                if (
                  active instanceof HTMLAnchorElement &&
                  element.contains(active) &&
                  active.origin === location.origin &&
                  active.pathname.startsWith("/posts/")
                ) {
                  return "post_link";
                }
                return "other";
              });
        }
        const afterFrame = await capture(page, "search_pagination_after");
        frames.push(afterFrame);
        const afterMatchesQuery = searchCategoryPagination && (await queryMatches(query));
        let archiveBack;
        if (searchPaginationBack && orderPreserved && before && after && afterMatchesQuery) {
          step = "open_allowed_public_archive_after_pagination";
          const response = await page.goto(archive.href, {
            waitUntil: "domcontentloaded",
            timeout: 12000,
          });
          const heading = main.getByRole("heading", { level: 1 }).filter({ visible: true }).first();
          await heading.waitFor();
          if (!response?.ok() || page.url() !== archive.href) {
            return {
              status: "incomplete",
              step,
              dimensions,
              requestedTheme,
              frames,
              documentReceipts,
            };
          }
          frames.push(await capture(page, "search_pagination_archive"));

          step = "observe_native_public_pagination_return";
          await page.goBack({ waitUntil: "domcontentloaded" });
          await page.waitForURL(
            url => url.origin === home.origin && searchPagePaths.includes(url.pathname)
          );
          await expect.poll(() => queryMatches(query)).toBe(true);
          await results.first().waitFor();
          const returned = await readResults();
          const returnedFrame = await capture(page, "search_pagination_native_return");
          frames.push(returnedFrame);
          const activeRegion = await input.evaluate(node => {
            const active = document.activeElement;
            if (active === document.body) return "body";
            if (active === node) return "search";
            return active instanceof HTMLAnchorElement ? "link" : "other";
          });
          archiveBack = {
            beforeScrollY: afterFrame.scrollY,
            returnedScrollY: returnedFrame.scrollY,
            activeRegion,
            queryRestored: await queryMatches(query),
            initialOrderRestored: initial.primaryPaths.every(
              (post, position) => returned.primaryPaths?.[position] === post
            ),
            mounted: summarize(returned.primaryPaths),
          };
        }
        return {
          status: orderPreserved ? "observed" : "primary_results_unverified",
          ...(archiveBack ? { archiveBack } : {}),
          ...(searchCategoryPagination ? { query, beforeMatchesQuery, afterMatchesQuery } : {}),
          ...(keyboard ? { keyboard } : {}),
          dimensions,
          requestedTheme,
          before,
          after,
          rawLinks,
          orderPreserved,
          frames,
          documentReceipts,
        };
      }
      const result = await input.evaluate(node => {
        const active = document.activeElement;
        const box = node.getBoundingClientRect();
        return {
          activeRegion: active === node ? "search" : active === document.body ? "body" : "other",
          inViewport: box.width > 0 && box.height > 0 && box.top < innerHeight && box.bottom > 0,
        };
      });
      frames.push(await capture(page, "search_shortcut_arrived"));
      return { status: "observed", dimensions, requestedTheme, result, frames, documentReceipts };
    }

    step = "locate_home_links";
    const latest = main.getByRole("link", { name: "看看最新更新", exact: true });
    const categories = main.getByRole("link", { name: "按分类开始浏览", exact: true });
    await latest.waitFor();
    if (!homeUpdatesKeyboard) await categories.waitFor();
    const identifyLink = link =>
      link.evaluate(element => {
        const url = new URL(element.href);
        const safe =
          url.origin === location.origin &&
          !url.search &&
          !element.hasAttribute("download") &&
          (!element.target || element.target === "_self");
        return safe ? { route: url.pathname, fragment: url.hash } : null;
      });
    const latestLink = await identifyLink(latest);
    const categoryLink = homeUpdatesKeyboard ? null : await identifyLink(categories);
    const isAnchor = link =>
      link?.route === home.pathname && /^#[a-z][a-z0-9_-]{0,63}$/i.test(link.fragment);
    const categoryRoutes = [categoriesHome.pathname, categoriesHomeAlias.pathname];
    const categoryTarget = isAnchor(categoryLink)
      ? "home_anchor"
      : categoryRoutes.includes(categoryLink?.route) && !categoryLink.fragment
        ? "category_index"
        : null;
    if (!isAnchor(latestLink)) {
      return {
        status: "home_latest_target_unverified",
        dimensions,
        requestedTheme,
        documentReceipts,
      };
    }
    const fragment = latestLink.fragment;
    const targetId = fragment.slice(1);
    const waitForAnchor = async id =>
      page.waitForFunction(anchorId => {
        const box = document.getElementById(anchorId)?.getBoundingClientRect();
        return box && box.height > 0 && box.top < innerHeight && box.bottom > 0;
      }, id);
    const shownStats = await main.locator("dt").evaluateAll(labels => {
      const values = {};
      const expected = new Map([
        ["总文章", "documents"],
        ["总分类", "categories"],
        ["总题目", "questions"],
        ["总字数", "words"],
      ]);
      for (const label of labels) {
        const field = expected.get(label.textContent?.trim());
        const value = label.nextElementSibling?.textContent?.trim();
        if (field && label.nextElementSibling?.tagName === "DD" && /^[\d,.]+[kKmM]?$/.test(value)) {
          values[field] = value;
        }
      }
      return values;
    });
    frames.push(await capture(page, "home_initial"));

    step = "jump_to_latest";
    let latestKeyboard;
    if (homeUpdatesKeyboard) {
      const tabs = await tabToCategoryControl(page, latest);
      if (tabs === null) {
        return { status: "home_latest_tab_unverified", dimensions, requestedTheme, frames };
      }
      const forward = await inspectLinkFocus(latest, "latest");
      frames.push(await capture(page, "home_latest_focused"));
      await page.keyboard.press("Tab");
      const departure = await inspectLinkFocus(latest, "latest");
      await page.keyboard.press("Shift+Tab");
      const reverse = await inspectLinkFocus(latest, "latest");
      frames.push(await capture(page, "home_latest_refocused"));
      if (!forward.focusVisible || departure.focused || !reverse.focusVisible) {
        return { status: "home_latest_focus_unverified", dimensions, requestedTheme, frames };
      }
      latestKeyboard = { tabs, forward, departure, reverse };
      await page.keyboard.press("Enter");
    } else {
      await latest.click();
    }
    await page.waitForURL(new URL(fragment, home).href);
    await waitForAnchor(targetId);
    latestTarget = await page.evaluate(id => {
      const target = document.getElementById(id);
      const box = target.getBoundingClientRect();
      return {
        inViewport: box.top < innerHeight && box.bottom > 0,
        hasHeading: Boolean(target.querySelector("h2, h3") || target.matches("h2, h3")),
        datedLinks: target.querySelectorAll("a[href] time[datetime]").length,
      };
    }, targetId);
    frames.push(await capture(page, "home_latest"));
    if (latestKeyboard) {
      latestKeyboard.arrival = await page.evaluate(id => {
        const target = document.getElementById(id);
        const active = document.activeElement;
        if (active === target) return "target";
        if (active === document.body) return "body";
        return target?.contains(active) ? "inside" : "other";
      }, targetId);
      step = "return_from_latest";
      await page.goBack({ waitUntil: "domcontentloaded" });
      await page.waitForURL(home.href);
      await homeHeading.waitFor();
      latestKeyboard.returned = await inspectLinkFocus(latest, "latest");
      frames.push(await capture(page, "home_latest_returned"));
      return {
        status: "observed",
        dimensions,
        requestedTheme,
        latestTarget,
        latestKeyboard,
        frames,
        documentReceipts,
      };
    }
    if (observeHomeArchive) {
      step = "open_archive_from_latest";
      const link = main.getByRole("link", { name: "查看归档", exact: true });
      await link.waitFor();
      const inLatestSection = await link.evaluate(
        (anchor, id) => document.getElementById(id)?.contains(anchor) === true,
        targetId
      );
      const target = await identifyLink(link);
      if (![archive.pathname, archiveAlias.pathname].includes(target?.route) || target.fragment) {
        return {
          status: "home_updates_archive_target_unverified",
          dimensions,
          requestedTheme,
          latestTarget,
          frames,
          documentReceipts,
        };
      }
      await link.click();
      await page.waitForURL(archive.href, { waitUntil: "domcontentloaded" });
      await main.getByRole("heading", { level: 1 }).filter({ visible: true }).first().waitFor();
      frames.push(await capture(page, "home_updates_archive"));

      step = "return_from_archive";
      await page.goBack({ waitUntil: "domcontentloaded" });
      await page.waitForURL(url => url.origin === home.origin && url.pathname === home.pathname);
      await homeHeading.waitFor();
      const returnedToLatest = await page.evaluate(hash => location.hash === hash, fragment);
      frames.push(await capture(page, "home_updates_returned"));
      return {
        status: "observed",
        dimensions,
        requestedTheme,
        shownStats,
        latestTarget,
        inLatestSection,
        returnedToLatest,
        frames,
        documentReceipts,
      };
    }
    if (!categoryTarget) {
      return {
        status: "home_category_target_unverified",
        dimensions,
        requestedTheme,
        shownStats,
        latestTarget,
        categoryLinkIsLocal: Boolean(categoryLink),
        categoryRoute: /^[a-z/-]{1,64}$/i.test(categoryLink?.route ?? "")
          ? categoryLink.route
          : null,
        frames,
        documentReceipts,
      };
    }

    step = "restore_home_before_keyboard";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(home.href);
    await page.reload({ waitUntil: "domcontentloaded" });
    await homeHeading.waitFor();
    await categories.waitFor();

    step = "open_category_index_by_keyboard";
    categoryTabs = await tabToCategoryControl(page, categories);
    if (!categoryTabs) {
      return { status: "home_category_focus_unobserved", dimensions, requestedTheme, frames };
    }
    const { focusVisible, outlineStyle, outlineWidth, fitsViewport } =
      await inspectLinkFocus(categories);
    categoryFocus = { focusVisible, outlineStyle, outlineWidth, fitsViewport };
    frames.push(await capture(page, "home_category_focused"));
    await page.keyboard.press("Enter");
    if (categoryTarget === "home_anchor") {
      await page.waitForURL(new URL(categoryLink.fragment, home).href);
      await waitForAnchor(categoryLink.fragment.slice(1));
    } else {
      await page.waitForURL(categoriesHome.href, { waitUntil: "domcontentloaded" });
      await main.getByRole("heading", { level: 1 }).filter({ visible: true }).first().waitFor();
    }
    frames.push(await capture(page, "home_category_open"));

    step = "return_from_categories";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(home.href, { waitUntil: "domcontentloaded" });
    await homeHeading.waitFor();
    const returnFocus = await categories.evaluate(link => {
      if (link === document.activeElement) return "link";
      return document.activeElement === document.body ? "body" : "other";
    });
    frames.push(await capture(page, "home_returned"));
    return {
      status: "observed",
      dimensions,
      requestedTheme,
      shownStats,
      latestTarget,
      categoryTarget,
      categoryTabs,
      categoryFocus,
      returnFocus,
      frames,
      documentReceipts,
    };
  } catch (error) {
    return {
      status: "incomplete",
      dimensions,
      requestedTheme,
      step,
      error: error.name,
      latestTarget,
      categoryTabs,
      categoryFocus,
      frames,
      documentReceipts,
    };
  } finally {
    await context.close();
  }
}

async function captureCategory(page, phase) {
  const frame = await capture(page, phase);
  const categoryMetrics = await page.evaluate(() => {
    const main = document.querySelector("main");
    const links = Array.from(main.querySelectorAll("a[href]:not([download])")).filter(
      link => link.origin === location.origin && link.pathname.startsWith("/posts/")
    );
    const paths = new Set(links.map(link => link.pathname));
    const visible = links.filter(
      link => link.getClientRects().length && getComputedStyle(link).visibility === "visible"
    );
    const isInClosedDetails = link => {
      let details = link.closest("details");
      while (details) {
        const summary = Array.from(details.children).find(child => child.tagName === "SUMMARY");
        if (!details.open && !summary?.contains(link)) return true;
        details = details.parentElement?.closest("details");
      }
      return false;
    };
    const closedLinks = links.filter(isInClosedDetails);
    const openLinks = links.filter(link => !isInClosedDetails(link));
    const visibilityOptions = { visibilityProperty: true };
    const visibleLinks = openLinks.filter(link => link.checkVisibility(visibilityOptions));
    const pathsInClosedDetails = new Set(closedLinks.map(link => link.pathname));
    const browserVisiblePaths = new Set(visibleLinks.map(link => link.pathname));
    const declared = document.title.match(/(\d+)\s*篇/);
    return {
      declaredArticles: declared ? Number(declared[1]) : null,
      articlePaths: paths.size,
      repeatedArticlePathOccurrences: links.length - paths.size,
      renderedArticlePaths: new Set(visible.map(link => link.pathname)).size,
      articlePathsInClosedDetails: pathsInClosedDetails.size,
      browserVisibleArticlePathsOutsideClosedDetails: browserVisiblePaths.size,
      openDetails: main.querySelectorAll("details[open]").length,
    };
  });
  return { ...frame, categoryMetrics };
}

async function inspectDisclosedArticle(target) {
  return target.evaluateAll((links, allowed) => {
    const matching = links.filter(link => allowed.includes(link.href));
    return matching.map(link => {
      const details = link.closest("details");
      const closed = link.closest("details:not([open])");
      const summary = closed?.querySelector(":scope > summary");
      return {
        inDisclosure: Boolean(details),
        inClosedContent: Boolean(closed && !summary?.contains(link)),
        visible: link.checkVisibility({ visibilityProperty: true }),
        focused: document.activeElement === link,
        focusVisible: link.matches(":focus-visible"),
      };
    });
  }, allowedDisclosedArticle);
}

async function tabToCategoryControl(page, target) {
  for (let tabs = 1; tabs <= 96; tabs++) {
    await page.keyboard.press("Tab");
    const focused = await target.evaluate(
      element => document.activeElement === element && element.matches(":focus-visible")
    );
    if (focused) return tabs;
  }
  return null;
}

async function inspectLinkFocus(target, label = "title") {
  return target.evaluate((link, targetLabel) => {
    const box = link.getBoundingClientRect();
    const style = getComputedStyle(link);
    const active = document.activeElement;
    const outlineWidth = Number.parseFloat(style.outlineWidth);
    const outlineOffset = Number.parseFloat(style.outlineOffset);
    const outlineReach = Math.max(0, outlineWidth + outlineOffset);
    return {
      focused: active === link,
      focusVisible: active === link && link.matches(":focus-visible"),
      activeRegion: active === link ? targetLabel : active === document.body ? "body" : "other",
      outlineStyle: style.outlineStyle,
      outlineWidth,
      fitsViewport:
        box.width > 0 &&
        box.height > 0 &&
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= innerWidth &&
        box.bottom <= innerHeight,
      ...(["card", "latest"].includes(targetLabel)
        ? {
            outlineOffset,
            outlineFitsViewport:
              style.outlineStyle !== "none" &&
              outlineWidth > 0 &&
              box.left - outlineReach >= 0 &&
              box.top - outlineReach >= 0 &&
              box.right + outlineReach <= innerWidth &&
              box.bottom + outlineReach <= innerHeight,
          }
        : {}),
    };
  }, label);
}

async function observeDisclosedMasthead(page, frames, homeRequests) {
  const title = page.locator("a.site-title").filter({ visible: true });
  const keyboard = {};
  let step = "find_reading_title";
  try {
    if (
      (await title.count()) !== 1 ||
      !(await title.evaluate(
        (link, expected) =>
          link.href === expected && !link.hasAttribute("download") && link.target !== "_blank",
        home.href
      ))
    ) {
      return { status: "home_title_unverified", step, keyboard };
    }
    frames.push(await capture(page, "category_masthead_before"));

    step = "tab_to_reading_title";
    keyboard.titleTabs = await tabToCategoryControl(page, title);
    if (keyboard.titleTabs === null) return { status: "home_title_tab_unverified", step, keyboard };
    keyboard.forward = await inspectLinkFocus(title);
    await page.keyboard.press("Tab");
    keyboard.departure = await inspectLinkFocus(title);
    await page.keyboard.press("Shift+Tab");
    keyboard.reverse = await inspectLinkFocus(title);
    frames.push(await capture(page, "category_masthead_focused"));
    if (keyboard.departure.focused || !keyboard.reverse.focusVisible) {
      return { status: "home_title_reverse_tab_unverified", step, keyboard };
    }

    step = "open_home";
    homeRequests.phase = "enter_home";
    await page.keyboard.press("Enter");
    await page.waitForURL(home.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").waitFor();
    frames.push(await capture(page, "category_masthead_home"));

    step = "return_to_disclosed_article";
    homeRequests.phase = "back_to_article";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(disclosedArticle.href, { waitUntil: "domcontentloaded" });
    await page.locator("main h1").first().waitFor();
    if ((await title.count()) !== 1) {
      return { status: "returned_title_unverified", step, keyboard };
    }
    keyboard.firstBack = await inspectLinkFocus(title);
    frames.push(await capture(page, "category_masthead_returned"));
    return { status: "observed", keyboard };
  } catch (error) {
    return { status: "incomplete", step, error: error.name, keyboard };
  }
}

async function openDisclosedArticle(page, target, frames, homeRequests) {
  const visible = target.filter({ visible: true });
  const open = await inspectDisclosedArticle(target);
  if (open.length !== 1 || open[0].inClosedContent || !open[0].visible) {
    return { status: "disclosed_article_unverified", open };
  }
  let articleTabs;
  if (categoryArticleTab) {
    articleTabs = await tabToCategoryControl(page, visible);
    if (articleTabs === null) return { status: "article_tab_unverified", open };
  } else {
    await visible.focus();
  }
  const focused = await inspectDisclosedArticle(target);
  if (!focused[0]?.focused) return { status: "article_focus_unverified", open, focused };
  frames.push(await captureCategory(page, "category_article_focused"));

  await page.keyboard.press("Enter");
  await page.waitForURL(disclosedArticle.href, { waitUntil: "domcontentloaded" });
  await page.locator("main h1").first().waitFor();
  frames.push(await capture(page, "category_article_opened"));

  const masthead = homeRequests
    ? await observeDisclosedMasthead(page, frames, homeRequests)
    : undefined;
  if (masthead && masthead.status !== "observed") {
    return { status: "masthead_observation_incomplete", open, focused, articleTabs, masthead };
  }
  if (homeRequests) homeRequests.phase = "back_to_category";
  await page.goBack({ waitUntil: "domcontentloaded" });
  await page.waitForURL(computerCategory.href, { waitUntil: "domcontentloaded" });
  await page.locator("main h1").first().waitFor();
  frames.push(await captureCategory(page, "category_article_back"));
  const back = await inspectDisclosedArticle(target);
  return { status: "observed", open, focused, back, articleTabs, masthead };
}

async function observeCategoryDisclosure(browser, dimensions) {
  const context = await newViewportContext(browser, dimensions);
  const frames = [];
  const documentReceipts = [];
  let step = "open_category";
  let paletteSelection;
  const homeRequests = categoryMasthead ? { phase: "before_enter", responses: [] } : undefined;
  try {
    await routeReadOnly(context, documentReceipts, homeRequests);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const response = await page.goto(computerCategory.href, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    if (!response?.ok() || page.url() !== computerCategory.href) {
      return {
        status: "category_unavailable",
        dimensions,
        httpStatus: response?.status() ?? null,
        documentReceipts,
      };
    }
    const main = page.locator("main");
    const heading = main.getByRole("heading", { level: 1, name: "计算机408", exact: true });
    await heading.waitFor();
    if (categoryDark) {
      step = "select_category_dark_palette";
      paletteSelection = await selectDarkTheme(page);
      if (paletteSelection !== "dark_selected") {
        return {
          status: "dark_palette_unverified",
          dimensions,
          paletteSelection,
          documentReceipts,
        };
      }
    }
    if (categoryMastheadDark) {
      // Establish the same keyboard starting point after selecting the dark palette.
      step = "reload_dark_category_before_keyboard";
      const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
      await heading.waitFor();
      if (!reloaded?.ok() || page.url() !== computerCategory.href) {
        return { status: "dark_category_reload_unverified", dimensions, paletteSelection };
      }
      await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    }
    const expand = main.getByRole("button", { name: "展开全部分类", exact: true });
    const collapse = main.getByRole("button", { name: /^(收起|折叠)全部分类$/ });
    await expand.waitFor();
    frames.push(await captureCategory(page, "category_initial"));
    const target = main.locator('details a[href*="/408-one-page-summary"]');
    let initial;
    if (categoryArticle) {
      initial = await inspectDisclosedArticle(target);
      if (initial.length !== 1 || !initial[0].inClosedContent) {
        return { status: "initial_disclosure_unverified", dimensions, initial, frames };
      }
    }

    step = "expand_category";
    let expandTabs;
    if (categoryArticleTab) {
      expandTabs = await tabToCategoryControl(page, expand);
      if (expandTabs === null) {
        return { status: "expand_tab_unverified", dimensions, initial, frames, documentReceipts };
      }
    } else {
      await expand.focus();
    }
    await page.keyboard.press("Enter");
    await collapse.waitFor();
    frames.push(await captureCategory(page, "category_expanded"));

    if (categoryArticle) {
      step = "follow_disclosed_article";
      const result = await openDisclosedArticle(page, target, frames, homeRequests);
      const articleLoaded = documentReceipts.some(
        receipt => receipt.route === disclosedArticle.pathname && receipt.status === 200
      );
      let status = result.status;
      if (status === "observed" && !articleLoaded) status = "article_response_unverified";
      if (
        status === "observed" &&
        categoryMastheadDark &&
        frames.some(frame => frame.actualTheme !== "dark")
      ) {
        status = "dark_palette_not_preserved";
      }
      return {
        ...result,
        status,
        dimensions,
        paletteSelection,
        initial,
        expandTabs,
        frames,
        documentReceipts,
        homeResponses: homeRequests?.responses,
      };
    }

    step = "collapse_category";
    await collapse.click();
    await expand.waitFor();
    frames.push(await captureCategory(page, "category_collapsed"));

    step = "reload_category";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await heading.waitFor();
    await expand.waitFor();
    frames.push(await captureCategory(page, "category_reloaded"));
    let status = reloaded?.ok() ? "observed" : "reload_unverified";
    if (categoryDark && frames.some(frame => frame.actualTheme !== "dark")) {
      status = "dark_palette_not_preserved";
    }
    return { status, dimensions, paletteSelection, frames, documentReceipts };
  } catch (error) {
    return { status: "incomplete", dimensions, step, error: error.name, frames, documentReceipts };
  } finally {
    await context.close();
  }
}

async function observeDeepCategory(browser, dimensions) {
  const context = await newViewportContext(browser, dimensions);
  const frames = [];
  const documentReceipts = [];
  let step = "open_deep_category";
  let parentSignals;
  let paletteSelection = "default_palette";
  try {
    await routeReadOnly(context, documentReceipts);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const direct = await page.goto(organizationCategory.href, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    if (!direct?.ok() || page.url() !== organizationCategory.href) {
      return { status: "deep_category_unavailable", dimensions, documentReceipts };
    }

    const main = page.locator("main");
    const leafHeading = main.getByRole("heading", {
      level: 1,
      name: "计算机组成原理",
      exact: true,
    });
    const parentHeading = main.getByRole("heading", { level: 1, name: "思维导图", exact: true });
    await leafHeading.waitFor();
    if (deepDark) {
      step = "select_deep_category_dark_palette";
      paletteSelection = await selectDarkTheme(page);
      if (paletteSelection !== "dark_selected") {
        return {
          status: "dark_palette_unverified",
          dimensions,
          paletteSelection,
          documentReceipts,
        };
      }
    }
    frames.push(await captureCategory(page, "deep_direct"));

    step = "reload_deep_category";
    const reloaded = await page.reload({ waitUntil: "domcontentloaded" });
    await leafHeading.waitFor();
    frames.push(await captureCategory(page, "deep_reloaded"));
    if (!reloaded?.ok()) {
      return { status: "reload_unverified", dimensions, frames, documentReceipts };
    }

    step = "follow_parent_breadcrumb";
    const parentLinks = page.getByRole("link", { name: "思维导图", exact: true }).filter({
      visible: true,
    });
    const candidates = await parentLinks.evaluateAll(
      (links, allowed) =>
        links.map(link => ({
          allowed: allowed.includes(link.href),
          navigation: Boolean(link.closest('nav, [role="navigation"]')),
        })),
      allowedMindmapParents
    );
    const matches = candidates
      .map((candidate, index) => ({ ...candidate, index }))
      .filter(candidate => candidate.allowed);
    const navigationMatches = matches.filter(candidate => candidate.navigation);
    const target = navigationMatches.length === 1 ? navigationMatches : matches;
    parentSignals = {
      visibleNameMatches: candidates.length,
      allowedTargetMatches: matches.length,
      navigationTargetMatches: navigationMatches.length,
    };
    if (target.length !== 1) {
      return {
        status: "parent_link_unverified",
        dimensions,
        parentSignals,
        frames,
        documentReceipts,
      };
    }
    await parentLinks.nth(target[0].index).click();
    await page.waitForURL(url => allowedMindmapParents.includes(url.href), {
      waitUntil: "domcontentloaded",
    });
    await parentHeading.waitFor();
    frames.push(await captureCategory(page, "deep_parent"));

    step = "return_to_deep_category";
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForURL(organizationCategory.href, { waitUntil: "domcontentloaded" });
    await leafHeading.waitFor();
    frames.push(await captureCategory(page, "deep_back"));

    const darkRetained = !deepDark || frames.every(frame => frame.actualTheme === "dark");
    return {
      status: darkRetained ? "observed" : "dark_palette_not_preserved",
      dimensions,
      paletteSelection,
      parentSignals,
      frames,
      documentReceipts,
    };
  } catch (error) {
    return {
      status: "incomplete",
      dimensions,
      step,
      error: error.name,
      parentSignals,
      frames,
      documentReceipts,
    };
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const browserVersion = browser.version();
const evidence = [];
try {
  if (observeHome) {
    for (const dimensions of [viewport, { width: 1440, height: 900 }]) {
      for (const theme of ["gray", "dark"]) {
        evidence.push(await observeHomeNavigation(browser, dimensions, theme));
      }
    }
  } else if (observeArchives || observePosts || observeCategory || observeCategoryDeep) {
    const observe = observeCategoryDeep
      ? observeDeepCategory
      : observeCategory
        ? observeCategoryDisclosure
        : observePosts
          ? observePostsHub
          : observeArchive;
    for (const dimensions of [viewport, { width: 1440, height: 900 }]) {
      evidence.push(await observe(browser, dimensions));
    }
  } else {
    for (const colorScheme of ["light", "dark"]) {
      evidence.push(await observeTag(browser, colorScheme));
    }
  }
} finally {
  await browser.close();
}

const sourceHash = createHash("sha256")
  .update(await readFile(new URL(import.meta.url)))
  .digest("hex");
const surfaces = [
  { enabled: categoryMasthead, name: "category-masthead", source: computerCategory },
  { enabled: categoryArticle, name: "category-article", source: computerCategory },
  { enabled: observeCategory, name: "category", source: computerCategory },
  { enabled: observeCategoryDeep, name: "category-deep", source: organizationCategory },
  { enabled: observePosts, name: "posts", source: posts },
  { enabled: searchHistory, name: "search-history", source: home },
  { enabled: searchDeparture, name: "search-departure", source: home },
  { enabled: searchBlankEntry, name: "search-blank-entry", source: home },
  { enabled: searchCategoryTree, name: "search-category-tree", source: home },
  { enabled: searchExcerpt, name: "search-excerpt", source: home },
  { enabled: searchIme, name: "search-ime", source: home },
  { enabled: searchOrder, name: "search-order", source: home },
  { enabled: searchRetry, name: "search-retry", source: home },
  { enabled: searchPagination, name: "search-pagination", source: home },
  { enabled: searchShortcut, name: "search-shortcut", source: home },
  { enabled: homeUpdatesKeyboard, name: "home-updates-jump", source: home },
  { enabled: observeHomeArchive, name: "home-updates-archive", source: home },
  { enabled: observeHomeCards, name: "home-category-cards", source: home },
  { enabled: observeHome, name: "home-navigation", source: home },
  { enabled: observeArchives, name: "archive", source: archive },
];
const { name: surface, source } = surfaces.find(candidate => candidate.enabled) ?? {
  name: "tag",
  source: index,
};
const filename = `reference-${surface}-observation.json`;
await writeFile(
  path.join(process.env.INTEGRATION_REPORT, filename),
  JSON.stringify(
    {
      source: source.href,
      tagRoute: detail.pathname,
      alternateTagRoute: alternate.pathname,
      publicPaletteFallback: home.href,
      tagLinkAlias: detailAlias.pathname,
      tagIndexAlias: indexAlias.pathname,
      articleRoute: categoryArticle ? disclosedArticle.pathname : article.pathname,
      canonicalRedirect: "only verified alias; fresh browser navigation",
      candidateCommit: process.env.FOLIO_REFERENCE_TAG_COMMIT,
      ...(observeHomeCards
        ? { categoryCardActivation: homeCardsKeyboard ? "keyboard" : "pointer" }
        : {}),
      ...(searchPagination
        ? {
            searchPaginationActivation: searchPaginationKeyboard ? "keyboard" : "pointer",
            ...(searchPaginationBack ? { searchPaginationBack: true } : {}),
            searchPaginationBoundary: searchPaginationFinal ? "terminal" : "one_page",
            ...(searchCategoryPagination ? { searchPaginationQuery: categorySearchQuery } : {}),
            ...(searchTopicPaginationFinal
              ? {
                  searchPaginationEntry: "topic_direct_query",
                  searchPaginationViewport: "first_appended_link",
                }
              : {}),
            ...(searchCategoryPaginationDirect
              ? {
                  searchPaginationEntry: "direct_query",
                  searchPaginationViewport: "first_appended_link",
                }
              : {}),
          }
        : {}),
      probeSha256: sourceHash,
      browser: "chromium",
      browserVersion,
      requestedViewport: viewport,
      requestedPalette: archiveDark || categoryDark || deepDark ? "dark" : undefined,
      archiveScenario: archiveUndated ? "undated" : undefined,
      captures: "ephemeral; only dimensions and hashes are exported",
      evidence,
    },
    null,
    2
  ) + "\n"
);
const label = `Reference ${surface} observation: `;
process.stdout.write(label + JSON.stringify(evidence) + "\n");

if (searchBlankEntry) {
  for (const observation of evidence) {
    const { dimensions, requestedTheme, status, step, error } = observation;
    const { opened, headerQuery, returned, linkCounts } = observation;
    const signals = { status, step, error, opened, headerQuery, returned, linkCounts };
    const receipt = { dimensions, requestedTheme, ...signals };
    process.stdout.write(`FOLIO_PUBLIC_SEARCH_BLANK_ENTRY ${JSON.stringify(receipt)}\n`);
  }
}

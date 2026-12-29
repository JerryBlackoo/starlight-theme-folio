// Only original application fixtures on the loopback preview; no private learning records.
import { writeFile } from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import { test, expect, capture, choosePalette, palette } from "./helpers";

async function tabTo(page: Page, target: Locator) {
  for (let tabs = 1; tabs <= 96; tabs++) {
    await page.keyboard.press("Tab");
    const focused = await target.evaluate(
      element => document.activeElement === element && element.matches(":focus-visible")
    );
    if (focused) return tabs;
  }
  throw Error("The expected control did not receive sequential keyboard focus.");
}

test("F-011 home Study tools works with keyboard and Back", async ({ page }, info) => {
  await page.goto("/");
  const theme = palette(info);
  await choosePalette(page, theme);
  await page.reload();

  const caption = page.locator(".folio-home-features > p");
  const link = caption.getByRole("link", { name: "Open study tools", exact: true });
  const captureDetail = async (target: Locator, phase: string) => {
    await target.screenshot({
      path: info.outputPath(`INTEGRATED-STUDY-home-tools-detail-${phase}.png`),
      animations: "disabled",
    });
  };
  await expect(link).toHaveAttribute("href", "/fixtures/study-tools/");
  await expect(link).not.toBeFocused();
  await caption.scrollIntoViewIfNeeded();
  await capture(page, info, "INTEGRATED-STUDY", "home-study-tools-before", { fullPage: false });
  await captureDetail(caption, "before");

  const tabs = await tabTo(page, link);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport({ ratio: 1 });
  const focus = await link.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      visible: element.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(focus.visible).toBe(true);
  expect(focus.outlineStyle).not.toBe("none");
  expect(focus.outlineWidth).toBeGreaterThan(0);
  await capture(page, info, "INTEGRATED-STUDY", "home-study-tools-focused", { fullPage: false });
  await captureDetail(caption, "focused");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/fixtures/study-tools/");
  const heading = page.getByRole("heading", { level: 1, name: "Study tools", exact: true });
  await expect(heading).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await capture(page, info, "INTEGRATED-STUDY", "home-study-tools-destination", {
    fullPage: false,
  });
  await captureDetail(heading, "destination");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.search && !url.hash);
  await expect(page.locator("#folio-home-heading")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(link).toHaveAttribute("href", "/fixtures/study-tools/");
  const returnFocus = await link.evaluate(element => {
    if (element === document.activeElement) return "link";
    return document.activeElement === document.body ? "body" : "other";
  });
  await caption.scrollIntoViewIfNeeded();
  await capture(page, info, "INTEGRATED-STUDY", "home-study-tools-returned", { fullPage: false });
  await captureDetail(caption, "returned");
  await writeFile(
    info.outputPath("home-study-tools-keyboard.json"),
    JSON.stringify({ profile: info.project.name, theme, tabs, focus, returnFocus }) + "\n"
  );
});

test("Integrated study desk, practice, stable search and local note", async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await choosePalette(page, "gray");
  const openTools = page.locator("[data-folio-study-tools]");
  await expect(openTools).toBeVisible();
  await openTools.click();
  await expect(page).toHaveURL(/\/fixtures\/study-tools\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Study tools" })).toBeVisible();
  const main = page.locator("main .sl-markdown-content");
  await expect(main).toHaveCount(1);
  for (const [label, route] of [
    ["Reading sample", "/fixtures/reading/"],
    ["Practice mode", "/fixtures/practice/"],
    ["Answer comparison", "/fixtures/question-grading/"],
    ["Answer summary", "/fixtures/question-summary/"],
    ["Article catalog", "/posts/"],
    ["Question search", "/fixtures/question-search/"],
    ["Personal note", "/fixtures/learning-note/"],
    ["Wrongbook", "/mistakes/"],
    ["Local backup", "/fixtures/learning-backup/"],
    ["Vocabulary workstation", "/fixtures/word-atlas/"],
    ["Recitation player", "/fixtures/recitation/"],
    ["Visual study", "/fixtures/visual-study/"],
    ["Metadata catalog", "/fixtures/metadata-feed/catalog.md"],
  ]) {
    await expect(main.getByRole("link", { name: label, exact: true })).toHaveAttribute(
      "href",
      route
    );
    const response = await page.request.get(route);
    expect(response.ok()).toBe(true);
  }
  await capture(page, info, "INTEGRATED-STUDY", "tools", { fullPage: false });
  await main.getByRole("link", { name: "Reading sample", exact: true }).click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/$/);
  await expect(page.locator("details[data-answer]")).toHaveJSProperty("open", false);
  await page
    .locator('[data-folio-study-mode="reading"]')
    .getByRole("link", { name: "Practice mode", exact: true })
    .click();
  await expect(page).toHaveURL(/\/fixtures\/practice\/$/);
  const progress = page.locator("[data-folio-practice-progress]");
  const question = page.locator('[data-folio-practice-question="fixture-study-sum"]');
  const response = question.getByRole("textbox", { name: "Your response" });
  await expect(progress).toHaveText("0 / 2 submitted");
  await expect(question.locator("[data-folio-practice-answer]")).toBeHidden();
  await response.fill("12");
  await question.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(progress).toHaveText("1 / 2 submitted");
  await expect(question.locator("[data-folio-practice-answer-text]")).toHaveText("12");
  await capture(page, info, "INTEGRATED-STUDY", "practice", { fullPage: false });
  await question.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(response).toHaveValue("");
  await expect(progress).toHaveText("0 / 2 submitted");
  await expect(question.locator("[data-folio-practice-answer]")).toBeHidden();
  await page.getByRole("link", { name: "Exit practice", exact: true }).click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/$/);

  await page.goto("/");
  await openTools.click();
  await main.getByRole("link", { name: "Question search", exact: true }).click();
  const input = page.getByRole("searchbox", { name: "题目关键词 / Question search" });
  await input.fill("x^2 - 1");
  await input.press("Enter");
  const results = page.locator("[data-folio-question-results] li");
  await expect(results).toHaveCount(1);
  const result = results.getByRole("link");
  await expect(result).toHaveAttribute("href", /#question-expanded-one$/);
  await result.click();
  await expect(page).toHaveURL(/\/fixtures\/question-bank\/#question-expanded-one$/);
  await expect(page.locator("#question-expanded-one")).toBeVisible();
  await page.reload();
  await expect(page.locator("#question-expanded-one")).toBeVisible();
  await capture(page, info, "INTEGRATED-STUDY", "search-anchor", { fullPage: false });

  await page.goto("/");
  await openTools.click();
  await main.getByRole("link", { name: "Personal note", exact: true }).click();
  const note = page.locator("[data-folio-question-note]");
  const text = note.locator("[data-note-text]");
  const favorite = note.locator("[data-note-favorite]");
  const marked = note.locator("[data-note-marked]");
  await expect(text).toBeEnabled();
  await text.fill("Original synthetic integrated note.");
  await favorite.check();
  await marked.check();
  await note.getByRole("button", { name: "Save note" }).click();
  await expect(note.locator("[data-note-status]")).toHaveText("Saved locally.");
  await page.reload();
  await expect(text).toHaveValue("Original synthetic integrated note.");
  await expect(favorite).toBeChecked();
  await expect(marked).toBeChecked();
  await capture(page, info, "INTEGRATED-STUDY", "note-restored", { fullPage: false });
  // This is a fresh fixture-only browser context; clear this test's own note.
  await note.locator("[data-note-delete]").click();
  await note.locator("[data-note-confirm]").click();
  await expect(text).toHaveValue("");
  await expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true
  );
});

test("F-014 tag index, selected articles, reload and Back", async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.goto("/tags/");
  const theme = palette(info);
  await choosePalette(page, theme);

  const articlesByTag = {
    "study-catalog": ["/fixtures/catalog-dated/", "/fixtures/catalog-undated/"],
    synthetic: ["/fixtures/reading/", "/fixtures/catalog-dated/", "/fixtures/catalog-undated/"],
    arithmetic: ["/fixtures/reading/"],
  };
  type FixtureTag = keyof typeof articlesByTag;
  const index = page.locator(".folio-tags-shell");
  const tagLink = (tag: FixtureTag) => index.locator(`a.folio-tag-pill[href="/tags/${tag}/"]`);
  const verifyViewport = async () => {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  };
  const verifyIndex = async () => {
    await expect(page).toHaveURL(/\/tags\/$/);
    await expect(index.getByRole("heading", { level: 1, name: "Tags" })).toBeVisible();
    for (const tag of Object.keys(articlesByTag) as FixtureTag[]) {
      await expect(tagLink(tag).locator(".folio-tag-name")).toHaveText(tag);
      await expect(tagLink(tag).locator(".folio-tag-count")).toHaveText(
        String(articlesByTag[tag].length)
      );
    }
    await verifyViewport();
  };

  const detail = page.locator(".folio-tag-detail");
  const articleLinks = detail.locator(".folio-tag-posts a.folio-day-link");
  const verifyDetail = async (tag: FixtureTag) => {
    const expected = articlesByTag[tag];
    await expect(page).toHaveURL(url => url.pathname === `/tags/${tag}/`);
    await expect(detail.getByRole("heading", { level: 1, name: `Tag: ${tag}` })).toBeVisible();
    const count = new RegExp(`^${expected.length} pages?$`);
    await expect(detail.locator(".folio-tag-meta").getByText(count)).toBeVisible();
    await expect(articleLinks).toHaveCount(expected.length);
    const hrefs = await articleLinks.evaluateAll(links =>
      links.map(link => link.getAttribute("href"))
    );
    expect(hrefs).toEqual(expected);
    await verifyViewport();
  };

  await verifyIndex();
  await capture(page, info, "INTEGRATED-STUDY", "tags-index", { fullPage: false });

  await tagLink("study-catalog").click();
  await verifyDetail("study-catalog");
  await capture(page, info, "INTEGRATED-STUDY", "tags-detail", { fullPage: false });
  await page.reload();
  await verifyDetail("study-catalog");
  await capture(page, info, "INTEGRATED-STUDY", "tags-reloaded", { fullPage: false });

  await detail.locator('a.folio-day-link[href="/fixtures/catalog-dated/"]').click();
  await expect(page).toHaveURL(/\/fixtures\/catalog-dated\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dated reading note" })).toBeVisible();
  await verifyViewport();
  await capture(page, info, "INTEGRATED-STUDY", "tags-article", { fullPage: false });

  await page.goBack();
  await verifyDetail("study-catalog");
  await capture(page, info, "INTEGRATED-STUDY", "tags-after-article", { fullPage: false });

  await page.goBack();
  await verifyIndex();
  await capture(page, info, "INTEGRATED-STUDY", "tags-back", { fullPage: false });

  // The broader and narrower tags share one article but retain separate results.
  for (const tag of ["synthetic", "arithmetic"] as const) {
    await tagLink(tag).click();
    await verifyDetail(tag);
    await capture(page, info, "INTEGRATED-STUDY", `tags-${tag}`, { fullPage: false });
    await detail.getByRole("link", { name: "All tags", exact: true }).click();
    await verifyIndex();
  }
});

test("F-013 category disclosure retains article links", async ({ page }, info) => {
  await page.goto("/categories/");
  await choosePalette(page, palette(info));
  await page.getByRole("link", { name: "Synthetic samples", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/fixtures/");
  const main = page.locator("[data-folio-cat-root]");
  await expect(main.getByRole("heading", { level: 1, name: "Synthetic samples" })).toBeVisible();

  const branches = main.locator("details[data-folio-cat-branch]");
  const openBranches = main.locator("details[data-folio-cat-branch][open]");
  const expand = main.getByRole("button", { name: "Expand all", exact: true });
  const collapse = main.getByRole("button", { name: "Collapse all", exact: true });
  const articleLinks = branches.locator(".folio-cat-body a");
  const verify = async (open: boolean, phase: string) => {
    await expect(branches).toHaveCount(2);
    await expect(openBranches).toHaveCount(open ? 2 : 0);
    await expect(articleLinks).toHaveCount(2);
    await expect(main.getByRole("link", { name: "Empty sample", exact: true })).toHaveCount(0);
    await expect(open ? expand : collapse).toBeDisabled();
    await expect(open ? collapse : expand).toBeEnabled();

    const paths = await articleLinks.evaluateAll(links =>
      links.map(link => ({
        path: link.getAttribute("href"),
        inClosedGroup: Boolean(link.closest("details:not([open])")),
        browserVisible: link.checkVisibility({ visibilityProperty: true }),
      }))
    );
    expect(paths.map(({ path, inClosedGroup }) => ({ path, inClosedGroup }))).toEqual([
      { path: "/fixtures/reading/", inClosedGroup: !open },
      { path: "/fixtures/practice/", inClosedGroup: !open },
    ]);
    const browserVisibleArticlePathsOutsideClosedDetails = new Set(
      paths.filter(link => !link.inClosedGroup && link.browserVisible).map(link => link.path)
    ).size;
    expect(browserVisibleArticlePathsOutsideClosedDetails).toBe(open ? 2 : 0);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(fits).toBe(true);
    await capture(page, info, "INTEGRATED-STUDY", phase, { fullPage: false });
    const metrics = {
      openDetails: await openBranches.count(),
      articlePaths: new Set(paths.map(link => link.path)).size,
      browserVisibleArticlePathsOutsideClosedDetails,
      fitsViewport: fits,
    };
    await writeFile(
      info.outputPath("category-disclosure-" + phase + ".json"),
      JSON.stringify(metrics) + "\n"
    );
  };

  await verify(false, "categories-initial");
  await expand.focus();
  await expect(expand).toBeFocused();
  await expand.press("Enter");
  await verify(true, "categories-expanded");
  await collapse.click();
  await verify(false, "categories-collapsed");
  await page.reload();
  await verify(false, "categories-reloaded");
  const expandTabs = await tabTo(page, expand);
  await page.keyboard.press("Enter");
  await expect(collapse).toBeEnabled();
  const readingLink = branches.locator('a[href="/fixtures/reading/"]');
  await expect(readingLink).toBeVisible();
  const articleTabs = await tabTo(page, readingLink);
  await writeFile(
    info.outputPath("category-disclosure-categories-keyboard.json"),
    JSON.stringify({ profile: info.project.name, expandTabs, articleTabs }) + "\n"
  );
  await expect(readingLink).toBeFocused();
  await capture(page, info, "INTEGRATED-STUDY", "categories-disclosed-focused", {
    fullPage: false,
  });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/fixtures/reading/");
  await expect(page.getByRole("heading", { level: 1, name: "Reading sample" })).toBeVisible();
  await capture(page, info, "INTEGRATED-STUDY", "categories-disclosed-opened", { fullPage: false });

  const homeLink = page
    .locator("[data-folio-header-root]")
    .getByRole("link", { name: "Learning Site Fixture", exact: true });
  await expect(homeLink).toHaveAttribute("href", "/");
  await expect(homeLink).not.toBeFocused();
  await capture(page, info, "INTEGRATED-STUDY", "categories-masthead-before", { fullPage: false });
  const titleTabs = await tabTo(page, homeLink);
  await page.keyboard.press("Tab");
  await expect(homeLink).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(homeLink).toBeFocused();
  await expect(homeLink).toBeInViewport({ ratio: 1 });
  const titleFocus = await homeLink.evaluate(link => {
    const style = getComputedStyle(link);
    return {
      visible: link.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  expect(titleFocus.visible).toBe(true);
  expect(titleFocus.outlineStyle).not.toBe("none");
  expect(titleFocus.outlineWidth).toBeGreaterThan(0);
  await capture(page, info, "INTEGRATED-STUDY", "categories-masthead-focused", { fullPage: false });

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.search && !url.hash);
  await expect(page.locator("#folio-home-heading")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(info));
  await capture(page, info, "INTEGRATED-STUDY", "categories-masthead-home", { fullPage: false });

  const studyTools = page.getByRole("link", { name: "Open study tools", exact: true });
  const studyIntro = page.locator(".folio-home-features > p").filter({ has: studyTools });
  await expect(studyIntro).toHaveText(
    "Use the existing reading, category, search and archive pages. Open study tools."
  );
  await expect(studyTools).toHaveAttribute("href", "/fixtures/study-tools/");
  await studyIntro.screenshot({
    path: info.outputPath("INTEGRATED-STUDY-home-tools-caption.png"),
    animations: "disabled",
  });

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/fixtures/reading/");
  await expect(page.getByRole("heading", { level: 1, name: "Reading sample" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(info));
  const firstBackFocus = await homeLink.evaluate(link => {
    if (link === document.activeElement) return "title";
    return document.activeElement === document.body ? "body" : "other";
  });
  await capture(page, info, "INTEGRATED-STUDY", "categories-masthead-returned", {
    fullPage: false,
  });
  await writeFile(
    info.outputPath("category-disclosure-categories-masthead-keyboard.json"),
    JSON.stringify({
      profile: info.project.name,
      titleTabs,
      reverseFocus: true,
      titleFocus,
      firstBackFocus,
    }) + "\n"
  );

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/categories/fixtures/");
  await expect(main.getByRole("heading", { level: 1, name: "Synthetic samples" })).toBeVisible();
  await expect(openBranches).toHaveCount(0);
  await expect(readingLink).toBeHidden();
  await expect(readingLink).not.toBeFocused();
  await capture(page, info, "INTEGRATED-STUDY", "categories-disclosed-back", { fullPage: false });
  await main.getByRole("link", { name: "Reading samples", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/fixtures/reading/");
  await expect(main.getByRole("heading", { level: 1, name: "Reading samples" })).toBeVisible();

  const empty = await page.goto("/categories/fixtures/empty-sample/");
  expect(empty?.status()).toBe(200);
  await expect(main.getByRole("heading", { level: 1, name: "Empty sample" })).toBeVisible();
  await expect(main.locator(".folio-cat-total")).toHaveText("0 pages");
  const emptyArticles = main.locator(".folio-cat-leaf");
  await expect(emptyArticles.getByRole("heading", { name: "All pages" })).toBeVisible();
  await expect(emptyArticles.getByRole("link")).toHaveCount(0);
  await expect(branches).toHaveCount(0);
  await expect(expand).toHaveCount(0);
  await expect(collapse).toHaveCount(0);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits).toBe(true);
  await capture(page, info, "INTEGRATED-STUDY", "categories-empty-direct", { fullPage: false });

  await main
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Synthetic samples", exact: true })
    .click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/fixtures/");
  await expect(main.getByRole("heading", { level: 1, name: "Synthetic samples" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Empty sample", exact: true })).toHaveCount(0);
});

test("F-013 category disclosure lists one document in two branches without double counting", async ({
  page,
}, info) => {
  await page.goto("/categories/");
  await choosePalette(page, palette(info));
  const topicCard = page.locator(".folio-cat-card").filter({
    has: page.getByRole("heading", { level: 2, name: "Topic review" }),
  });
  await expect(topicCard.locator(".folio-cat-card__count-line")).toHaveText([
    /2\s*subcategories/,
    /1\s*page/,
  ]);
  const linkToTopic = topicCard.getByRole("heading", { level: 2 }).getByRole("link");
  await linkToTopic.scrollIntoViewIfNeeded();
  await capture(page, info, "INTEGRATED-STUDY", "categories-multiple-index", {
    fullPage: false,
  });

  await linkToTopic.click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/topic-review/");
  const main = page.locator("[data-folio-cat-root]");
  await expect(main.locator(".folio-cat-total")).toHaveText("1 page");
  const branches = main.locator("details[data-folio-cat-branch]");
  await expect(branches).toHaveCount(2);
  await expect(main.locator("details[data-folio-cat-branch][open]")).toHaveCount(0);
  await main.getByRole("button", { name: "Expand all", exact: true }).press("Enter");
  await expect(main.locator("details[data-folio-cat-branch][open]")).toHaveCount(2);

  const excerptLinks = branches.locator('.folio-cat-body a[href="/fixtures/reading/"]');
  await expect(excerptLinks).toHaveCount(2);
  for (const link of await excerptLinks.all()) {
    await expect(link).toBeVisible();
  }
  const titleNames = await excerptLinks
    .locator(".folio-table-post-title")
    .evaluateAll(titles => titles.map(title => getComputedStyle(title).viewTransitionName));
  expect(titleNames).toEqual(["none", "none"]);
  await capture(page, info, "INTEGRATED-STUDY", "categories-multiple-parent", {
    fullPage: false,
  });

  const first = main.getByRole("link", { name: "First topic", exact: true });
  await first.click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/topic-review/first/");
  await expect(main.locator(".folio-cat-total")).toHaveText("1 page");
  await expect(main.locator('.folio-day-link[href="/fixtures/reading/"]')).toHaveCount(1);
  await capture(page, info, "INTEGRATED-STUDY", "categories-multiple-first", { fullPage: false });

  await main.getByRole("link", { name: "Topic review", exact: true }).click();
  await main.getByRole("link", { name: "Second topic", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/topic-review/second/");
  await expect(main.locator(".folio-cat-total")).toHaveText("1 page");
  const article = main.locator('.folio-day-link[href="/fixtures/reading/"]');
  await expect(article).toHaveCount(1);
  await expect(article).toHaveAttribute("href", "/fixtures/reading/");
  await capture(page, info, "INTEGRATED-STUDY", "categories-multiple-second", {
    fullPage: false,
  });
  await article.click();
  await expect(page).toHaveURL(url => url.pathname === "/fixtures/reading/");
  await expect(page.getByRole("heading", { level: 1, name: "Reading sample" })).toBeVisible();
});

test("F-013 category disclosure reaches a fourth-level article", async ({ page }, info) => {
  const leaf = "/categories/depth-fixture/level-two/level-three/level-four/";
  const article = "/depth-fixture/level-two/level-three/level-four/deep-note/";
  await page.goto("/categories/");
  await choosePalette(page, palette(info));
  const nestedCategory = page.getByRole("link", { name: "Nested samples", exact: true });
  const nestedCard = page.getByRole("article").filter({ has: nestedCategory });
  const counts = nestedCard.locator(".folio-cat-card__count-line");
  await expect(counts).toHaveText([/^1\s*subcategory$/, /^1\s*page$/]);
  await nestedCategory.scrollIntoViewIfNeeded();
  await expect(nestedCategory).toBeInViewport();
  await capture(page, info, "INTEGRATED-STUDY", "categories-index-singular", { fullPage: false });
  await nestedCategory.click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/depth-fixture/");

  const main = page.locator("[data-folio-cat-root]");
  await expect(main.getByRole("heading", { level: 1, name: "Nested samples" })).toBeVisible();
  await expect(main.locator(".folio-cat-total")).toHaveText("1 page");
  const branches = main.locator("details[data-folio-cat-branch]");
  const openBranches = main.locator("details[data-folio-cat-branch][open]");
  const articleLink = main.locator(`a[href="${article}"]`);
  await expect(branches).toHaveCount(3);
  await expect(openBranches).toHaveCount(0);
  await expect(articleLink).toHaveCount(1);
  await expect(articleLink).toContainText("Nested study note");
  await expect(articleLink).toBeHidden();
  await capture(page, info, "INTEGRATED-STUDY", "categories-deep-collapsed", { fullPage: false });

  const expand = main.getByRole("button", { name: "Expand all", exact: true });
  await expand.focus();
  await expect(expand).toBeFocused();
  await expand.press("Enter");
  await expect(openBranches).toHaveCount(3);
  await expect(articleLink).toHaveAttribute("href", article);
  await expect(articleLink).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits).toBe(true);
  await capture(page, info, "INTEGRATED-STUDY", "categories-deep-expanded", { fullPage: false });

  await main.getByRole("link", { name: "Leaf collection", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === leaf);
  await expect(main.getByRole("heading", { level: 1, name: "Leaf collection" })).toBeVisible();
  await expect(main.locator(".folio-cat-total")).toHaveText("1 page");
  await expect(branches).toHaveCount(0);
  await expect(articleLink).toBeVisible();
  await capture(page, info, "INTEGRATED-STUDY", "categories-deep-leaf", { fullPage: false });

  await articleLink.click();
  await expect(page).toHaveURL(url => url.pathname === article);
  await expect(page.getByRole("heading", { level: 1, name: "Nested study note" })).toBeVisible();
});

test("F-013 category disclosure keeps deep navigation state", async ({ page }, info) => {
  const parent = "/categories/depth-fixture/level-two/level-three/";
  const leaf = parent + "level-four/";
  const article = "/depth-fixture/level-two/level-three/level-four/deep-note/";
  const theme = palette(info);
  const main = page.locator("[data-folio-cat-root]");
  const breadcrumb = main.getByRole("navigation", { name: "Breadcrumb" });
  const current = breadcrumb.locator('[aria-current="page"]');
  const parentLink = breadcrumb.locator(`a[href="${parent}"]`);
  const verifyLeaf = async () => {
    await expect(page).toHaveURL(url => url.pathname === leaf);
    await expect(main.getByRole("heading", { level: 1, name: "Leaf collection" })).toBeVisible();
    await expect(current).toHaveAttribute("href", leaf);
    await expect(parentLink).toHaveCount(1);
    await expect(parentLink).toBeVisible();
    await expect(main.locator(`a[href="${article}"]`)).toBeVisible();
  };
  const save = async (phase: string) => {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    await capture(page, info, "INTEGRATED-STUDY", `categories-deep-${phase}`, { fullPage: false });
  };

  const direct = await page.goto(leaf);
  expect(direct?.ok()).toBe(true);
  await choosePalette(page, theme);
  await verifyLeaf();
  await save("direct");

  const reloaded = await page.reload();
  expect(reloaded?.ok()).toBe(true);
  await verifyLeaf();
  await save("reloaded");

  await parentLink.click();
  await expect(page).toHaveURL(url => url.pathname === parent);
  await expect(current).toHaveAttribute("href", parent);
  await expect(main.getByRole("heading", { level: 1, name: "Notes collection" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Leaf collection", exact: true })).toHaveAttribute(
    "href",
    leaf
  );
  await save("parent");

  await page.goBack();
  await verifyLeaf();
  await save("back");
});

test("F-013 category disclosure excludes unassigned notes", async ({ page }, info) => {
  test.skip(process.env.FOLIO_CATEGORY_ASSIGNMENT_FIXTURE !== "1", "Requires assignment fixtures");
  const assigned = "/others/assigned-note/";
  const unassigned = "/unassigned-fixture/unassigned-note/";
  await page.goto("/categories/");
  await choosePalette(page, palette(info));
  const otherCategory = page.getByRole("link", { name: "Other study notes", exact: true });
  const card = page.getByRole("article").filter({ has: otherCategory });
  const entries = card.locator(".folio-cat-card__entries a");
  await expect(entries).toHaveCount(1);
  await expect(entries).toHaveAttribute("href", assigned);
  await expect(card.locator(".folio-cat-card__count-line").last()).toHaveText(/^1\s*page$/);
  await otherCategory.scrollIntoViewIfNeeded();
  await expect(otherCategory).toBeInViewport();
  const titleFits = await otherCategory.evaluate(link => {
    const heading = link.closest("h2");
    if (!heading) return false;
    const bounds = heading.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(link);
    const fragments = Array.from(range.getClientRects());
    return (
      fragments.length > 0 &&
      fragments.every(
        fragment => fragment.left >= bounds.left - 1 && fragment.right <= bounds.right + 1
      )
    );
  });
  expect(titleFits).toBe(true);
  await capture(page, info, "INTEGRATED-STUDY", "categories-assigned-card", { fullPage: false });

  await otherCategory.click();
  await expect(page).toHaveURL(url => url.pathname === "/categories/others/");
  const branch = page.locator("[data-folio-cat-root]");
  await expect(branch.getByRole("heading", { level: 1, name: "Other study notes" })).toBeVisible();
  await expect(branch.locator(".folio-cat-total")).toHaveText("1 page");
  await expect(branch.locator(`a[href="${assigned}"]`)).toBeVisible();
  await expect(branch.locator(`a[href="${unassigned}"]`)).toHaveCount(0);
  await capture(page, info, "INTEGRATED-STUDY", "categories-assigned-leaf", { fullPage: false });

  const response = await page.goto(unassigned);
  expect(response?.status()).toBe(200);
  const heading = page.getByRole("heading", { level: 1, name: "Unassigned notebook note" });
  await expect(heading).toBeVisible();
  await capture(page, info, "INTEGRATED-STUDY", "categories-unassigned-note", { fullPage: false });
});

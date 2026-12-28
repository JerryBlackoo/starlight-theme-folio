import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { capture, choosePalette, expect, palette, test } from "./helpers";

test("reading site title receives real forward and reverse Tab focus", async ({ page }, info) => {
  test.skip(
    ![undefined, "populated"].includes(process.env.FOLIO_ARTICLE_FIXTURE),
    "Uses the current populated application"
  );
  const theme = palette(info);
  const html = page.locator("html");
  const title = page
    .locator("[data-folio-header-root]")
    .getByRole("link", { name: "Learning Site Fixture", exact: true });
  if (info.project.name.startsWith("mobile-")) {
    await page.setViewportSize({ width: 320, height: 844 });
  }
  await page.goto("/fixtures/catalog-undated/");
  await choosePalette(page, theme);
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", theme);
  await expect(title).toHaveAttribute("href", "/");
  await expect(title).toBeVisible();
  await expect(title).not.toBeFocused();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  const style = () =>
    title.evaluate(node => {
      const css = getComputedStyle(node);
      return {
        outlineColor: css.outlineColor,
        outlineStyle: css.outlineStyle,
        outlineWidth: css.outlineWidth,
        outlineOffset: css.outlineOffset,
        boxShadow: css.boxShadow,
      };
    });
  const frame = name => capture(page, info, "F014-ARTICLES", name, { fullPage: false });
  const viewport = page.viewportSize();
  const box = await title.boundingBox();
  expect(viewport && box, "site-title clipping bounds").toBeTruthy();
  const x = Math.max(0, Math.floor(box.x) - 4);
  const y = Math.max(0, Math.floor(box.y) - 4);
  const clip = {
    x,
    y,
    width: Math.min(viewport.width, Math.ceil(box.x + box.width) + 4) - x,
    height: Math.min(viewport.height, Math.ceil(box.y + box.height) + 4) - y,
  };
  const paint = state =>
    page.screenshot({
      clip,
      path: info.outputPath("masthead-focus", state + ".png"),
      animations: "disabled",
      caret: "hide",
      scale: "css",
    });
  const hash = bytes => createHash("sha256").update(bytes).digest("hex");

  const before = await style();
  await frame("masthead-tab-before");
  const beforePaint = await paint("before");
  let tabs = 0;
  do {
    await page.keyboard.press("Tab");
    tabs++;
  } while (tabs < 8 && !(await title.evaluate(node => document.activeElement === node)));
  await expect(title).toBeFocused();
  await expect.poll(() => title.evaluate(node => node.matches(":focus-visible"))).toBe(true);
  await expect(title).toBeInViewport({ ratio: 1 });
  const after = await style();
  await frame("masthead-tab-focused");
  const afterPaint = await paint("after");
  expect(afterPaint.equals(beforePaint), "Tab should visibly change title pixels").toBe(false);

  await page.keyboard.press("Tab");
  await expect(title).not.toBeFocused();
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.matches(":focus-visible")))
    .toBe(true);
  await frame("masthead-tab-past");
  await page.keyboard.press("Shift+Tab");
  await expect(title).toBeFocused();
  await expect.poll(() => title.evaluate(node => node.matches(":focus-visible"))).toBe(true);
  await expect(title).toBeInViewport({ ratio: 1 });
  await frame("masthead-tab-returned");
  await writeFile(
    info.outputPath("masthead-tab-state.json"),
    JSON.stringify({
      profile: info.project.name,
      tabs,
      before,
      after,
      reverseFocus: true,
      clip,
      beforeSha256: hash(beforePaint),
      afterSha256: hash(afterPaint),
    }) + "\n"
  );
});

test("reading site title opens Home and returns to the same note", async ({ page }, info) => {
  test.skip(
    ![undefined, "populated"].includes(process.env.FOLIO_ARTICLE_FIXTURE),
    "Uses the current populated application"
  );
  const theme = palette(info);
  const route = "/fixtures/catalog-undated/";
  const heading = "Undated reading note";
  const root = page.locator("html");
  const header = page.locator("[data-folio-header-root]");
  const siteTitle = header.getByRole("link", { name: "Learning Site Fixture", exact: true });
  const frame = async phase => {
    await expect(root).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    await capture(page, info, "F014-ARTICLES", phase, { fullPage: false });
  };
  if (info.project.name.startsWith("mobile-")) {
    await page.setViewportSize({ width: 320, height: 844 });
  }

  await page.goto(route);
  await choosePalette(page, theme);
  await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  await expect(siteTitle).toHaveAttribute("href", "/");
  await page.reload();
  const reachTitle = async () => {
    for (let tabs = 0; tabs <= 8; tabs += 1) {
      const focused = await siteTitle.evaluate(
        link => link === document.activeElement && link.matches(":focus-visible")
      );
      if (focused) return tabs;
      if (tabs < 8) await page.keyboard.press("Tab");
    }
    return null;
  };
  const outboundTabs = await reachTitle();
  expect(outboundTabs).toBeGreaterThan(0);
  await frame("masthead-home-title");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/" && !url.search && !url.hash);
  await expect(page.locator("#folio-home-heading")).toBeVisible();
  await frame("masthead-home-open");

  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === route);
  await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  await expect(siteTitle).toBeVisible();
  await expect(siteTitle).toHaveAttribute("href", "/");
  const returnedFocus = await siteTitle.evaluate(link => {
    if (link === document.activeElement) return "title";
    return document.activeElement === document.body ? "body" : "other";
  });
  await frame("masthead-home-back");
  const returnTabs = await reachTitle();
  expect(returnTabs).not.toBeNull();
  await frame("masthead-home-refocused");
  await writeFile(
    info.outputPath("masthead-home-history.json"),
    JSON.stringify({ profile: info.project.name, outboundTabs, returnedFocus, returnTabs }) + "\n"
  );
});

test("articles, pagination, tags and archive navigation", async ({ page }, info) => {
  test.setTimeout(90_000);
  const theme = palette(info);
  await page.goto("/posts/");
  await choosePalette(page, theme);

  const catalog = page.locator(".folio-articles-shell");
  const summary = catalog.locator("[data-folio-articles-summary]");
  const pagination = catalog.getByRole("navigation", { name: "Article pages" });
  const previousLink = pagination.getByRole("link", { name: "Previous", exact: true });
  const nextLink = pagination.getByRole("link", { name: "Next", exact: true });
  const items = catalog.locator(".folio-day-link");
  await expect(catalog.getByRole("heading", { name: "Articles", exact: true })).toBeVisible();
  // Pin the original fixture inventory so both projections are independently checked.
  const expectedArticles = [
    "/fixtures/reading/",
    "/fixtures/catalog-dated/",
    "/fixtures/catalog-archive-alpha/",
    "/fixtures/catalog-archive-beta/",
    "/fixtures/catalog-undated/",
    "/fixtures/practice/",
    "/fixtures/question-bank/",
    "/fixtures/question-search/",
    "/fixtures/recitation/",
    "/fixtures/specialty-adapters/",
    "/fixtures/study-tools/",
    "/fixtures/visual-study/",
    "/fixtures/word-atlas/",
  ];
  const total = expectedArticles.length;
  const lastPage = Math.ceil(total / 2);
  const olderArticleRoutes = expectedArticles.slice(2, 4);
  const undatedArticleRoutes = expectedArticles.slice(4);
  const readHrefs = links =>
    links.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
  const verifyViewport = async () => {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  };

  const verifyKeyboardFocusPaint = async (link, key, phase) => {
    await page.mouse.move(0, 0);
    await link.scrollIntoViewIfNeeded();
    await expect(link).not.toBeFocused();
    const borderColor = () => link.evaluate(node => getComputedStyle(node).borderTopColor);
    const beforeColor = await borderColor();
    const captureLink = state =>
      link.screenshot({
        path: info.outputPath("pagination-focus", phase + "-" + state + ".png"),
        animations: "disabled",
        caret: "hide",
        scale: "css",
      });
    const before = await captureLink("before");

    await page.keyboard.press(key);
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect.poll(() => link.evaluate(node => node.matches(":focus-visible"))).toBe(true);
    await expect.poll(borderColor).not.toBe(beforeColor);
    const after = await captureLink("after");
    expect(after.equals(before), phase + " should paint the keyboard focus treatment").toBe(false);
  };

  for (let number = 1; number <= lastPage; number++) {
    const start = (number - 1) * 2 + 1;
    const end = Math.min(number * 2, total);
    await expect(page).toHaveURL(new RegExp(number === 1 ? "/posts/$" : "/posts/" + number + "/$"));
    await expect(summary).toHaveText(total + " articles • Showing " + start + "–" + end);
    await expect(pagination.locator('[aria-current="page"]')).toHaveText(
      "Page " + number + " of " + lastPage
    );
    await expect(items).toHaveCount(end - start + 1);
    const hrefs = await readHrefs(items);
    expect(hrefs).toEqual(expectedArticles.slice(start - 1, end));
    await verifyViewport();

    if (number === 1) {
      await expect(items.nth(0)).toContainText("Reading sample");
      await expect(items.nth(1)).toContainText("Dated reading note");
      const previous = pagination.getByText("Previous", { exact: true });
      await expect(previous).toHaveAttribute("aria-disabled", "true");
      await expect(previousLink).toHaveCount(0);
      await expect(previous).toHaveJSProperty("tabIndex", -1);
      await capture(page, info, "F014-ARTICLES", "first", { fullPage: false });

      await items.last().focus();
      await verifyKeyboardFocusPaint(nextLink, "Tab", "keyboard-first-next");
      await capture(page, info, "F014-ARTICLES", "keyboard-first-next", { fullPage: false });
      await page.keyboard.press("Enter");
      continue;
    }
    if (number === 2) {
      expect(hrefs).toEqual(olderArticleRoutes);

      await page.goBack();
      await expect(page).toHaveURL(/\/posts\/$/);
      await expect(summary).toHaveText(total + " articles • Showing 1–2");
      await expect(pagination.locator('[aria-current="page"]')).toHaveText("Page 1 of " + lastPage);
      expect(await readHrefs(items)).toEqual(expectedArticles.slice(0, 2));
      await verifyViewport();
      await capture(page, info, "F014-ARTICLES", "history-back", { fullPage: false });

      await page.goForward();
      await expect(page).toHaveURL(/\/posts\/2\/$/);
      await expect(summary).toHaveText(total + " articles • Showing " + start + "–" + end);
      await expect(pagination.locator('[aria-current="page"]')).toHaveText("Page 2 of " + lastPage);
      expect(await readHrefs(items)).toEqual(hrefs);
      await verifyViewport();
      await capture(page, info, "F014-ARTICLES", "history-forward", { fullPage: false });

      await page.reload();
      await expect(items).toHaveCount(end - start + 1);
      expect(await readHrefs(items)).toEqual(hrefs);
      await verifyViewport();
      await capture(page, info, "F014-ARTICLES", "reloaded", { fullPage: false });

      await items.last().focus();
      await page.keyboard.press("Tab");
      await expect(previousLink).toBeFocused();
      await verifyKeyboardFocusPaint(nextLink, "Tab", "keyboard-middle-next");
      await capture(page, info, "F014-ARTICLES", "keyboard-middle-next", { fullPage: false });
      await verifyKeyboardFocusPaint(previousLink, "Shift+Tab", "keyboard-middle-previous");
      await capture(page, info, "F014-ARTICLES", "keyboard-middle-previous", { fullPage: false });
      await page.keyboard.press("Tab");
      await expect(nextLink).toBeFocused();
      await page.keyboard.press("Enter");
      continue;
    }
    if (number === 3) {
      await expect(items.first()).toContainText("Undated reading note");
    }
    if (number === lastPage) {
      await expect(pagination.getByText("Next", { exact: true })).toHaveAttribute(
        "aria-disabled",
        "true"
      );
      await expect(nextLink).toHaveCount(0);
      await expect(pagination.getByText("Next", { exact: true })).toHaveJSProperty("tabIndex", -1);
      await capture(page, info, "F014-ARTICLES", "last", { fullPage: false });

      await items.last().focus();
      await page.keyboard.press("Tab");
      await expect(previousLink).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(pagination.locator(":focus")).toHaveCount(0);
      await expect(page.locator("a:focus, button:focus, [tabindex]:focus")).toHaveCount(1);
      await verifyKeyboardFocusPaint(previousLink, "Shift+Tab", "keyboard-last-previous");
      await capture(page, info, "F014-ARTICLES", "keyboard-last-previous", { fullPage: false });
    } else {
      await nextLink.click();
    }
  }

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(
    new RegExp(lastPage === 2 ? "/posts/$" : "/posts/" + (lastPage - 1) + "/$")
  );
  await catalog.getByRole("link", { name: "Tags", exact: true }).click();
  await expect(page).toHaveURL(/\/tags\/$/);
  const tag = page.locator('a.folio-tag-pill[href="/tags/study-catalog/"]');
  const precedingTag = page.locator('a.folio-tag-pill[href="/tags/synthetic/"]');
  const captureTag = phase => capture(page, info, "F014-ARTICLES", phase, { fullPage: false });
  await expect(tag).toHaveCount(1);
  await expect(tag.locator(".folio-tag-count")).toHaveText("2");

  await page.mouse.move(0, 0);
  await expect(tag).not.toBeFocused();
  const tagBorder = () => tag.evaluate(node => getComputedStyle(node).borderTopColor);
  const restingBorder = await tagBorder();
  await verifyViewport();
  await captureTag("tags-keyboard-index");
  await precedingTag.focus();
  await page.keyboard.press("Tab");
  await expect(tag).toBeFocused();
  await expect(tag).toBeInViewport({ ratio: 1 });
  await expect.poll(() => tag.evaluate(node => node.matches(":focus-visible"))).toBe(true);
  await expect.poll(tagBorder).not.toBe(restingBorder);
  await verifyViewport();
  await captureTag("tags-keyboard-index-focused");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tags\/study-catalog\/$/);
  const detail = page.locator(".folio-tag-detail");
  const detailArticles = detail.locator(".folio-tag-posts .folio-day-link");
  const allTags = detail.getByRole("link", { name: "All tags", exact: true });
  await expect(detail.getByRole("heading", { level: 1, name: "Tag: study-catalog" })).toBeVisible();
  expect(await readHrefs(detailArticles)).toEqual([
    "/fixtures/catalog-dated/",
    "/fixtures/catalog-undated/",
  ]);
  await verifyViewport();
  await expect(allTags).not.toBeFocused();
  await expect(allTags).toHaveCSS("text-decoration-line", "none");
  await captureTag("tags-keyboard-detail");

  await detailArticles.first().focus();
  await page.keyboard.press("Shift+Tab");
  await expect(allTags).toBeFocused();
  await expect(allTags).toBeInViewport({ ratio: 1 });
  await expect.poll(() => allTags.evaluate(node => node.matches(":focus-visible"))).toBe(true);
  await expect(allTags).toHaveCSS("text-decoration-line", "underline");
  await verifyViewport();
  await captureTag("tags-keyboard-detail-focused");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tags\/$/);
  await expect(tag.locator(".folio-tag-count")).toHaveText("2");
  await verifyViewport();
  await captureTag("tags-keyboard-restored");

  await page.goBack();
  await expect(page).toHaveURL(/\/tags\/study-catalog\/$/);
  await expect(detailArticles).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(/\/tags\/$/);
  await expect(tag).toBeVisible();

  await page.goto("/archives/");
  const archive = page.locator(".folio-archives-shell");
  const archiveGroups = archive.locator(".folio-year-group");
  const archivedArticles = archive.locator(".folio-day-link");
  const yearLabels = archiveGroups.locator(".folio-year-label");
  const yearCounts = archiveGroups.locator(".folio-year-count");
  const undatedGroup = archiveGroups.nth(2);
  const undatedPosts = undatedGroup.locator(".folio-day-link");
  const undatedNote = undatedGroup.getByRole("link", { name: "Undated reading note" });
  const verifyArchive = async () => {
    await expect(yearLabels).toHaveText(["2026", "2025", "Undated"]);
    await expect(yearCounts).toHaveText(["2", "2", String(total - 4)]);
    await expect(archivedArticles).toHaveCount(total);
    expect(await readHrefs(archivedArticles)).toEqual(expectedArticles);
    expect(await readHrefs(undatedPosts)).toEqual(undatedArticleRoutes);
    await expect(undatedGroup.locator("time.folio-day-date")).toHaveCount(0);
    await verifyViewport();
  };
  await verifyArchive();
  await capture(page, info, "F014-ARTICLES", "archive", { fullPage: false });

  const olderYear = archiveGroups.nth(1);
  const olderPosts = olderYear.locator(".folio-day-link");
  await expect(olderPosts).toHaveCount(2);
  expect(await readHrefs(olderPosts)).toEqual(olderArticleRoutes);
  await expect(olderYear.locator("time.folio-day-date")).toHaveAttribute("datetime", "2025-12-25");
  await olderPosts.first().click();
  await expect(page).toHaveURL(/\/fixtures\/catalog-archive-alpha\/$/);
  await expect(
    page.getByRole("heading", { name: "Foundations study note", exact: true })
  ).toBeVisible();
  await verifyViewport();
  await capture(page, info, "F014-ARTICLES", "archive-older-open", { fullPage: false });

  await page.goBack();
  await expect(page).toHaveURL(/\/archives\/$/);
  await verifyArchive();
  await capture(page, info, "F014-ARTICLES", "archive-restored", { fullPage: false });

  await undatedNote.scrollIntoViewIfNeeded();
  await expect(undatedNote).toBeInViewport();
  await capture(page, info, "F014-ARTICLES", "archive-undated", { fullPage: false });
  await undatedNote.click();
  await expect(page).toHaveURL(/\/fixtures\/catalog-undated\/$/);
  await expect(
    page.getByRole("heading", { name: "Undated reading note", exact: true })
  ).toBeVisible();
  const siteTitle = page
    .locator("[data-folio-header-root]")
    .getByRole("link", { name: "Learning Site Fixture", exact: true });
  await expect(siteTitle).toHaveAttribute("href", "/");
  const baseline = process.env.FOLIO_ARTICLE_FIXTURE === "masthead-before";
  const verifyTitle = async () => {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expect
      .poll(() =>
        siteTitle.evaluate(link => {
          const label = link.querySelector("span:not(.sr-only)");
          const wrapper = link.closest(".title-wrapper");
          if (!label || !wrapper) return { status: "missing title label or wrapper" };
          const labelBox = label.getBoundingClientRect();
          const wrapperBox = wrapper.getBoundingClientRect();
          const text = document.createRange();
          text.selectNodeContents(label);
          const lines = [...text.getClientRects()];
          const clipped = lines.some(
            line =>
              line.left < Math.max(labelBox.left, wrapperBox.left) - 1 ||
              line.right > Math.min(labelBox.right, wrapperBox.right) + 1 ||
              line.top < Math.max(labelBox.top, wrapperBox.top) - 1 ||
              line.bottom > Math.min(labelBox.bottom, wrapperBox.bottom) + 1
          );
          return {
            status: lines.length === 0 ? "unpainted" : clipped ? "clipped" : "fits",
            width: window.innerWidth,
            font: getComputedStyle(label).font,
            label: labelBox.toJSON(),
            wrapper: wrapperBox.toJSON(),
            lines: lines.map(line => line.toJSON()),
          };
        })
      )
      .toMatchObject({ status: baseline ? "clipped" : "fits" });
  };
  const viewport = page.viewportSize();
  if (viewport.width === 390) {
    await page.setViewportSize({ width: 320, height: viewport.height });
    await verifyTitle();
    await verifyViewport();
    await capture(page, info, "F014-ARTICLES", "archive-undated-open-compact", { fullPage: false });

    const root = page.locator("html");
    const drawer = page.locator("#starlight__sidebar");
    const toggle = page.locator("[data-folio-mobile-menu-toggle]");
    const content = page.locator(".main-frame");
    const home = drawer.getByRole("link", { name: "Home", exact: true });
    const expectClosedDrawer = async () => {
      await expect(root).not.toHaveAttribute("data-folio-mobile-nav", "open");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(content).not.toHaveAttribute("inert", /.*/);
    };

    await expect(toggle).toBeVisible();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(drawer).toBeVisible();
    await expect(content).toHaveAttribute("inert", "");
    await page.keyboard.press("Tab");
    await expect(home).toBeFocused();
    await capture(page, info, "F014-ARTICLES", "archive-undated-drawer-open-compact", {
      fullPage: false,
    });

    await page.keyboard.press("Escape");
    await expectClosedDrawer();
    await expect(toggle).toBeFocused();
    await expect(drawer).toBeHidden();
    if (!baseline) {
      await expect(toggle).toHaveCSS("outline-style", "solid");
      await expect(toggle).toHaveCSS("outline-width", "2px");
      await expect(toggle).toHaveCSS("outline-offset", "2px");
    }
    await capture(page, info, "F014-ARTICLES", "archive-undated-drawer-closed-compact", {
      fullPage: false,
    });

    await toggle.press("Enter");
    await expect(content).toHaveAttribute("inert", "");
    await page.setViewportSize({ width: 800, height: viewport.height });
    await expect(toggle).toBeHidden();
    await expectClosedDrawer();
    await verifyViewport();
    await page.setViewportSize({ width: 320, height: viewport.height });
    await expect(toggle).toBeVisible();
    await expectClosedDrawer();
    await expect(drawer).toBeHidden();
    await verifyTitle();
    await verifyViewport();

    await page.setViewportSize(viewport);
  }
  await verifyTitle();
  await verifyViewport();
  await capture(page, info, "F014-ARTICLES", "archive-undated-open", { fullPage: false });

  await page.goBack();
  await expect(page).toHaveURL(/\/archives\/$/);
  await verifyArchive();
  await undatedNote.scrollIntoViewIfNeeded();
  await capture(page, info, "F014-ARTICLES", "archive-undated-restored", { fullPage: false });

  await page
    .locator("footer.folio-footer")
    .getByRole("link", { name: "Articles", exact: true })
    .click();
  await expect(page).toHaveURL(/\/posts\/$/);
  await expect(items).toHaveCount(2);
  await items.first().click();
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
});

test("compact drawer closes on keyboard navigation and history", async ({ page }, info) => {
  test.setTimeout(60_000);
  const viewport = page.viewportSize();
  test.skip(viewport.width !== 390, "This check exercises the compact mobile drawer");
  await page.setViewportSize({ width: 320, height: viewport.height });

  const origin = "/fixtures/catalog-undated/";
  const destination = "/fixtures/reading/";
  const theme = palette(info);
  await page.goto("/archives/");
  await choosePalette(page, theme);
  const archiveNote = page
    .locator(".folio-archives-shell")
    .getByRole("link", { name: "Undated reading note" });
  await expect(archiveNote).toHaveAttribute("href", origin);
  await archiveNote.click();

  const root = page.locator("html");
  const toggle = page.locator("[data-folio-mobile-menu-toggle]");
  const drawer = page.locator("#starlight__sidebar");
  const main = page.locator(".main-frame");
  const home = drawer.getByRole("link", { name: "Home", exact: true });
  const reading = drawer.getByRole("link", { name: "Reading sample", exact: true });
  const verifyClosed = async (route, heading) => {
    await expect(page).toHaveURL(url => url.pathname === route);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(root).toHaveAttribute("data-theme", theme);
    await expect(root).not.toHaveAttribute("data-folio-mobile-nav", "open");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(drawer).toBeHidden();
    await expect(drawer.locator(":focus")).toHaveCount(0);
    await expect(main).toHaveCount(1);
    await expect(main).not.toHaveAttribute("inert", /.*/);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  };
  const open = async () => {
    await toggle.press("Enter");
    await expect(drawer).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(main).toHaveAttribute("inert", "");
  };
  const frame = name => capture(page, info, "F014-ARTICLES", name, { fullPage: false });
  const baseline = process.env.FOLIO_ARTICLE_FIXTURE === "masthead-before";
  const header = page.locator("[data-folio-header-root]");
  const verifyDestinationTitle = async () => {
    await expect(header.locator("[data-answers-toggle]")).toBeVisible();
    const title = header.getByRole("link", { name: "Learning Site Fixture", exact: true });
    await expect(title).toHaveAttribute("href", "/");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const readGeometry = () =>
      title.evaluate(link => {
        const label = link.querySelector("span:not(.sr-only)");
        const wrapper = link.closest(".title-wrapper");
        const scope = link.closest("[data-folio-header-root]");
        const menu = document.querySelector("[data-folio-mobile-menu-toggle]");
        if (!label || !wrapper || !scope || !menu) return { status: "missing header elements" };

        const labelBox = label.getBoundingClientRect();
        const wrapperBox = wrapper.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(label);
        const lines = [...text.getClientRects()];
        const controls = [
          ...scope.querySelectorAll(
            "[data-answers-toggle], .folio-search-link, [data-folio-prefs-toggle], [data-folio-theme-trigger]"
          ),
          menu,
        ]
          .map(control => control.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        const fits =
          lines.length > 0 &&
          lines.every(
            line =>
              line.left >= Math.max(labelBox.left, wrapperBox.left) - 1 &&
              line.right <= Math.min(labelBox.right, wrapperBox.right, controls[0].left) + 1 &&
              line.top >= Math.max(labelBox.top, wrapperBox.top) - 1 &&
              line.bottom <= Math.min(labelBox.bottom, wrapperBox.bottom) + 1
          );
        const controlsFit =
          controls.length === 5 &&
          controls.every(
            (box, index) =>
              box.width > 0 &&
              box.height > 0 &&
              box.left >= 0 &&
              box.right <= innerWidth &&
              (!index || controls[index - 1].right <= box.left + 1)
          );
        return {
          status: fits ? "fits" : "clipped",
          controlsFit,
          labelWidth: labelBox.width,
          lines: lines.map(box => box.toJSON()),
          controls: controls.map(box => box.toJSON()),
        };
      });
    await expect
      .poll(readGeometry)
      .toMatchObject({ status: baseline ? "clipped" : "fits", controlsFit: true });
    await info.attach("answer-toolbar-title", {
      body: Buffer.from(JSON.stringify(await readGeometry(), null, 2)),
      contentType: "application/json",
    });
  };

  await verifyClosed(origin, "Undated reading note");
  await open();
  await page.keyboard.press("Tab");
  await expect(home).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(reading).toBeFocused();
  await expect(reading).toHaveAttribute("href", destination);
  await expect.poll(() => reading.evaluate(node => node.matches(":focus-visible"))).toBe(true);
  await frame("drawer-history-link");

  await page.keyboard.press("Enter");
  await verifyClosed(destination, "Reading sample");
  await verifyDestinationTitle();
  await frame("drawer-history-destination");

  await page.goBack();
  await verifyClosed(origin, "Undated reading note");
  await frame("drawer-history-back");

  await open();
  await page.goForward();
  await verifyClosed(destination, "Reading sample");
  await verifyDestinationTitle();
  await frame("drawer-history-forward");
});

test("opening a drawer link in a new tab preserves the current drawer", async ({ page }, info) => {
  const viewport = page.viewportSize();
  test.skip(viewport.width !== 390, "This check exercises the compact mobile drawer");
  test.skip(process.env.FOLIO_ARTICLE_FIXTURE === "masthead-before", "Uses its own exact baseline");
  await page.setViewportSize({ width: 320, height: viewport.height });

  const origin = "/fixtures/catalog-undated/";
  const destination = "/fixtures/reading/";
  const baseline = process.env.FOLIO_ARTICLE_FIXTURE === "drawer-link-before";
  const theme = palette(info);
  await page.goto(origin);
  await choosePalette(page, theme);
  const toggle = page.locator("[data-folio-mobile-menu-toggle]");
  const drawer = page.locator("#starlight__sidebar");
  const main = page.locator(".main-frame");
  const link = drawer.getByRole("link", { name: "Reading sample", exact: true });
  const frame = phase => capture(page, info, "F014-ARTICLES", phase, { fullPage: false });
  const assertDrawer = async open => {
    await expect(page).toHaveURL(url => url.pathname === origin);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(toggle).toHaveAttribute("aria-expanded", String(open));
    if (open) {
      await expect(drawer).toBeVisible();
      await expect(main).toHaveAttribute("inert", "");
    } else {
      await expect(drawer).toBeHidden();
      await expect(main).not.toHaveAttribute("inert", /.*/);
    }
  };

  await toggle.press("Enter");
  await assertDrawer(true);
  await expect(link).toHaveAttribute("href", destination);
  await frame("drawer-new-tab-ready");

  const [newTab] = await Promise.all([
    page.context().waitForEvent("page"),
    link.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  try {
    await expect(newTab).toHaveURL(url => url.pathname === destination);
    const heading = newTab.getByRole("heading", { name: "Reading sample", exact: true });
    await expect(heading).toBeVisible();
  } finally {
    await newTab.close();
  }
  await assertDrawer(!baseline);
  await frame("drawer-new-tab-returned");

  await page.keyboard.press("Escape");
  await assertDrawer(false);
  if (!baseline) await expect(toggle).toBeFocused();
  await frame("drawer-new-tab-escape");
});

test("touch toggles the drawer and follows a same-tab sidebar link", async ({ page }, info) => {
  const viewport = page.viewportSize();
  test.skip(viewport.width !== 390, "This check uses the touch-enabled mobile profiles");
  test.skip(
    ["masthead-before", "drawer-link-before"].includes(process.env.FOLIO_ARTICLE_FIXTURE),
    "The baselines run their own scenarios"
  );
  await page.setViewportSize({ width: 320, height: viewport.height });

  const origin = "/fixtures/catalog-undated/";
  const destination = "/fixtures/reading/";
  const theme = palette(info);
  await page.goto(origin);
  await choosePalette(page, theme);

  const pointerTypes = [];
  await page.exposeFunction("recordFolioDrawerPointer", type => pointerTypes.push(type));
  await page.evaluate(() => {
    document.addEventListener(
      "pointerdown",
      event => {
        const selector = "[data-folio-mobile-menu-toggle], #starlight__sidebar a[href]";
        if (event.target instanceof Element && event.target.closest(selector)) {
          void window.recordFolioDrawerPointer(event.pointerType);
        }
      },
      { capture: true }
    );
  });

  const toggle = page.locator("[data-folio-mobile-menu-toggle]");
  const drawer = page.locator("#starlight__sidebar");
  const main = page.locator(".main-frame");
  const link = drawer.getByRole("link", { name: "Reading sample", exact: true });
  const frame = phase => capture(page, info, "F014-ARTICLES", phase, { fullPage: false });
  const assertDrawer = async (pathname, open) => {
    await expect(page).toHaveURL(url => url.pathname === pathname);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(toggle).toHaveAttribute("aria-expanded", String(open));
    if (open) {
      await expect(drawer).toBeVisible();
      await expect(main).toHaveAttribute("inert", "");
    } else {
      await expect(drawer).toBeHidden();
      await expect(main).not.toHaveAttribute("inert", /.*/);
    }
  };

  await assertDrawer(origin, false);
  await frame("drawer-touch-start");
  await toggle.tap();
  await assertDrawer(origin, true);
  await frame("drawer-touch-open");

  await toggle.tap();
  await assertDrawer(origin, false);
  await frame("drawer-touch-closed");

  await toggle.tap();
  await assertDrawer(origin, true);
  await expect(link).toHaveAttribute("href", destination);
  await link.tap();
  await assertDrawer(destination, false);
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
  await expect.poll(() => pointerTypes).toEqual(["touch", "touch", "touch", "touch"]);
  await frame("drawer-touch-destination");

  await page.goBack();
  await assertDrawer(origin, false);
  await expect(
    page.getByRole("heading", { name: "Undated reading note", exact: true })
  ).toBeVisible();
  await frame("drawer-touch-back");

  await page.goForward();
  await assertDrawer(destination, false);
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
  await frame("drawer-touch-forward");

  const browser = page.context().browser();
  expect(browser).not.toBeNull();
  await writeFile(
    info.outputPath("drawer-touch-input.json"),
    JSON.stringify({
      browser: browser.browserType().name(),
      version: browser.version(),
      profile: info.project.name,
      pointerTypes,
    }) + "\n"
  );
});

test("closing from the drawer footer restores focus to the menu button", async ({ page }, info) => {
  const viewport = page.viewportSize();
  test.skip(viewport.width !== 390, "This check uses the compact mobile profiles");
  test.skip(
    ["masthead-before", "drawer-link-before"].includes(process.env.FOLIO_ARTICLE_FIXTURE),
    "The other baselines run their own scenarios"
  );
  const baseline = process.env.FOLIO_ARTICLE_FIXTURE === "drawer-footer-before";
  await page.setViewportSize({ width: 320, height: viewport.height });

  const route = "/fixtures/catalog-undated/";
  const theme = palette(info);
  await page.goto(route);
  await choosePalette(page, theme);

  const menu = page.locator("[data-folio-mobile-menu-toggle]");
  const drawer = page.locator("#starlight__sidebar");
  const footer = drawer.locator("[data-folio-sidebar-toggle]");
  const main = page.locator(".main-frame");
  const frame = phase => capture(page, info, "F014-ARTICLES", phase, { fullPage: false });

  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(drawer).toBeVisible();
  await expect(main).toHaveAttribute("inert", "");
  await expect(footer).toHaveAccessibleName("Close navigation");
  await footer.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(footer).toBeFocused();
  await expect.poll(() => footer.evaluate(button => button.matches(":focus-visible"))).toBe(true);
  await frame("drawer-footer-open");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === route);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();
  await expect(main).not.toHaveAttribute("inert", /.*/);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { clientWidth, scrollWidth } = document.documentElement;
        return scrollWidth <= clientWidth;
      })
    )
    .toBe(true);
  const menuHasVisibleFocus = () => menu.evaluate(button => button.matches(":focus-visible"));
  await expect.poll(menuHasVisibleFocus).toBe(!baseline);
  await frame("drawer-footer-closed");
  await writeFile(
    info.outputPath("drawer-footer-focus.json"),
    JSON.stringify({
      profile: info.project.name,
      returnedFocus: await menuHasVisibleFocus(),
    }) + "\n"
  );
});

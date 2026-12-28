import { capture, choosePalette, expect, palette, test } from "./helpers";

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

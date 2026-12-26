import { test, expect, capture, choosePalette, palette } from "./helpers";

test("@F041.shell navigation, answer disclosure and refresh", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Learning Site Fixture", exact: true })
  ).toBeVisible();
  await choosePalette(page, palette(testInfo));
  const prose = page.locator(".sl-markdown-content");
  await expect(
    prose.getByText("This separate application contains only original synthetic samples.", {
      exact: false,
    })
  ).toBeVisible();
  await expect(prose.getByRole("heading", { name: "Browse samples", exact: true })).toBeVisible();
  await expect(prose.getByRole("listitem")).toHaveText([
    "Categories",
    "Archives",
    "Tags",
    "Search",
    "Mind map",
  ]);
  for (const link of ["reading sample", "Categories", "Archives", "Tags", "Search", "Mind map"]) {
    await expect(prose.getByRole("link", { name: link, exact: true })).toBeVisible();
  }
  const footer = page.locator("footer.folio-footer");
  await expect(footer).toBeVisible();
  await expect(footer).toContainText("Learning Site Fixture");
  await expect(footer).toContainText("Powered by Starlight Folio");
  await capture(page, testInfo, "F041.shell", "home");

  await page
    .locator(".sl-markdown-content")
    .getByRole("link", { name: "reading sample", exact: true })
    .click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/$/);
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  const answer = page.locator("details[data-answer]");
  await expect(answer).not.toHaveAttribute("open", /.*/);
  await capture(page, testInfo, "F041.shell", "answer-before");
  await answer.locator("summary").click();
  await expect(answer).toHaveAttribute("open", "");
  await expect(answer.getByText("The sum is five.", { exact: true })).toBeVisible();
  await capture(page, testInfo, "F041.shell", "answer-after");

  const scroll = await page.evaluate(() => ({
    start: window.scrollY,
    max: document.documentElement.scrollHeight - window.innerHeight,
  }));
  const target = Math.min(scroll.start + 600, scroll.max);
  expect(target, "The fixture must have room for an actual wheel scroll").toBeGreaterThan(
    scroll.start
  );
  await page.mouse.wheel(0, 600);
  await expect
    .poll(() => page.evaluate(y => Math.abs(window.scrollY - y) < 1, target), {
      message: "Wait for the wheel to reach its clamped scroll destination before reloading",
    })
    .toBe(true);
  await expect(page.getByRole("heading", { name: "Small table", exact: true })).toBeInViewport();
  await expect(page.locator(".sl-markdown-content math").first()).toBeVisible();
  await capture(page, testInfo, "F041.shell", "scrolled", { fullPage: false });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(answer).not.toHaveAttribute("open", /.*/);
  // This phase verifies refreshed state at a declared capture origin, not scroll restoration.
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  });
  await expect
    .poll(() => page.evaluate(() => ({ x: scrollX, y: scrollY })))
    .toEqual({ x: 0, y: 0 });
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeInViewport();
  await capture(page, testInfo, "F041.shell", "reloaded");
});

test("@F041.input search input, result navigation and empty state", async ({ page }, testInfo) => {
  await page.goto("/search/");
  await choosePalette(page, palette(testInfo));
  const input = page.getByRole("searchbox", { name: "Search this site", exact: true });
  await input.fill("sum");
  await input.press("Enter");
  const result = page.locator(".folio-search-result-link").filter({ hasText: "Reading sample" });
  await expect(result).toHaveCount(1);
  await expect(result).toBeVisible();
  await capture(page, testInfo, "F041.input", "results");
  await page.reload();
  await expect(input).toHaveValue("sum");
  await expect(result).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await result.click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/?$/);
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();

  await page.goto("/search/");
  await input.fill("zz_folio_fixture_no_match_2026");
  await input.press("Enter");
  await expect(page.locator("#folio-search-empty")).toBeVisible();
  await expect(page.locator(".folio-search-result-link")).toHaveCount(0);
  await capture(page, testInfo, "F041.input", "empty");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(page.locator("#folio-search-empty")).toBeHidden();
});

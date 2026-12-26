// The focused workflow runs this beside the reviewed original browser helpers.
import { test, expect, capture, choosePalette } from "./helpers";

test("F016 original reading preferences, palette and reload", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.goto("/fixtures/reading/");
  await choosePalette(page, "gray");
  const root = page.locator("html");
  const prefs = page.locator("[data-folio-prefs-toggle]");
  const menu = page.locator("[data-folio-prefs-menu]");
  const theme = page.locator("[data-folio-theme-trigger]");
  const themeMenu = page.locator("[data-folio-theme-menu]");
  await theme.click();
  await expect(themeMenu).toBeVisible();
  for (const color of ["gray", "green", "cream", "dark"]) {
    await expect(themeMenu.locator(`[data-folio-theme-option="${color}"]`)).toBeVisible();
  }
  await themeMenu.locator('[data-folio-theme-option="green"]').click();
  await expect(root).toHaveAttribute("data-theme", "green");
  await choosePalette(page, "dark");
  await choosePalette(page, "gray");

  await prefs.click();
  await expect(menu).toBeVisible();
  await expect(menu.locator('[data-pref-group="layout"] [role="radio"]')).toHaveCount(4);
  await expect(menu.locator('[data-pref-group="header"] [role="radio"]')).toHaveCount(4);
  await expect(menu.locator('[data-pref-group="table"] [role="radio"]')).toHaveCount(3);
  await expect(menu.locator("[data-pref-font-val]")).toHaveText("12pt");
  await expect(menu.locator("[data-pref-gap-val]")).toHaveText("1.3em");
  await expect(menu.locator('[data-folio-font-select="fontCjk"]')).toHaveAttribute(
    "data-value",
    "hei"
  );
  const latin = menu.locator('[data-folio-font-select="fontLatin"]');
  await expect(latin).toHaveAttribute("data-value", "mono");
  await capture(page, info, "F016.reader", "default-controls", { fullPage: false });

  await menu.locator('[data-pref="layout"][data-value="no-toc"]').click();
  await expect(root).toHaveAttribute("data-folio-layout", "no-toc");
  await menu.locator('[data-pref="table"][data-value="scroll"]').click();
  await expect(root).toHaveAttribute("data-folio-table", "scroll");
  await menu.locator('[data-font-tick="6"]').click();
  await expect(menu.locator("[data-pref-font-val]")).toHaveText("14pt");
  await menu.locator('[data-gap-tick="3"]').click();
  await expect(menu.locator("[data-pref-gap-val]")).toHaveText("0.65em");
  await latin.locator("[data-folio-select-trigger]").click();
  // The existing fixed dropdown can be portaled by its runtime.
  await page.locator('[role="option"][data-value="serif"]:visible').click();
  await expect(latin).toHaveAttribute("data-value", "serif");
  await expect(root).toHaveAttribute("data-folio-font-latin", "serif");
  await expect
    .poll(() => root.evaluate(el => el.style.getPropertyValue("--folio-doc-font-size")))
    .toBe("14pt");
  await expect
    .poll(() => root.evaluate(el => el.style.getPropertyValue("--folio-doc-block-gap")))
    .toBe("0.65em");
  await prefs.click();
  await expect(menu).toBeHidden();

  // A fresh document must still reflect the selected reading preferences.
  await page.reload();
  await expect(root).toHaveAttribute("data-folio-layout", "no-toc");
  await expect(root).toHaveAttribute("data-folio-table", "scroll");
  await expect(root).toHaveAttribute("data-folio-font-latin", "serif");
  await prefs.click();
  await expect(menu.locator("[data-pref-font-val]")).toHaveText("14pt");
  await expect(menu.locator("[data-pref-gap-val]")).toHaveText("0.65em");
  await capture(page, info, "F016.reader", "adjusted-reloaded", { fullPage: false });

  await menu.locator("[data-prefs-reset]").click();
  await expect(menu.locator("[data-pref-font-val]")).toHaveText("12pt");
  await expect(menu.locator("[data-pref-gap-val]")).toHaveText("1.3em");
  await expect(latin).toHaveAttribute("data-value", "mono");
  await expect(root).not.toHaveAttribute("data-folio-layout", /.+/);
  await expect(root).not.toHaveAttribute("data-folio-table", /.+/);
  await prefs.click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Reading sample" })).toBeVisible();
  await expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true
  );
});

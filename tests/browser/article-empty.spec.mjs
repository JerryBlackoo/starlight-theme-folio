import { capture, choosePalette, expect, palette, test } from "./helpers";

test("empty article, archive and tag indices remain navigable", async ({ page }, info) => {
  test.setTimeout(90_000);
  const response = await page.goto("/posts/");
  expect(response?.ok()).toBe(true);
  const theme = palette(info);
  await choosePalette(page, theme);

  const catalog = page.locator(".folio-articles-shell");
  const pagination = catalog.getByRole("navigation", { name: "Article pages" });
  const verifyLayout = async () => {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  };
  const verifyCatalog = async () => {
    await expect(page).toHaveURL(/\/posts\/$/);
    await expect(catalog.getByRole("heading", { level: 1, name: "Articles" })).toBeVisible();
    await expect(catalog.locator("[data-folio-articles-summary]")).toHaveText("0 articles");
    await expect(catalog.getByText("No articles are available in this collection.")).toBeVisible();
    await expect(catalog.locator(".folio-day-link")).toHaveCount(0);
    await expect(pagination.locator('[aria-current="page"]')).toHaveText("Page 1 of 1");
    await expect(pagination.locator('[aria-disabled="true"]')).toHaveText(["Previous", "Next"]);
    await expect(pagination.getByRole("link")).toHaveCount(0);
    await verifyLayout();
  };

  await verifyCatalog();
  await capture(page, info, "F014-ARTICLES", "empty-articles", { fullPage: false });

  await catalog.getByRole("link", { name: "Archives", exact: true }).click();
  await expect(page).toHaveURL(/\/archives\/$/);
  const archive = page.locator(".folio-archives-shell");
  await expect(archive.getByRole("heading", { level: 1, name: "Archives" })).toBeVisible();
  await expect(archive.getByText("No published pages yet.")).toBeVisible();
  await expect(archive.locator(".folio-year-group")).toHaveCount(0);
  await verifyLayout();
  await capture(page, info, "F014-ARTICLES", "empty-archives", { fullPage: false });

  await page.goBack();
  await verifyCatalog();
  await catalog.getByRole("link", { name: "Tags", exact: true }).click();
  await expect(page).toHaveURL(/\/tags\/$/);
  const tags = page.locator(".folio-tags-shell");
  await expect(tags.getByRole("heading", { level: 1, name: "Tags" })).toBeVisible();
  await expect(tags.getByText("No tags yet.")).toBeVisible();
  await expect(tags.locator(".folio-tag-pill")).toHaveCount(0);
  await verifyLayout();
  await capture(page, info, "F014-ARTICLES", "empty-tags", { fullPage: false });

  await page.goBack();
  await verifyCatalog();
  await capture(page, info, "F014-ARTICLES", "empty-restored", { fullPage: false });
});

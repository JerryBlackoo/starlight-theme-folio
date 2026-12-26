import { expect, test } from "@playwright/test";

test("articles, pagination, tags and archive navigation", async ({ page }, info) => {
  await page.goto("/posts/");
  const catalog = page.locator(".folio-articles-shell");
  await expect(catalog.getByRole("heading", { name: "Articles", exact: true })).toBeVisible();
  await expect(catalog.locator("[data-folio-articles-summary]")).toContainText(
    "10 articles • Showing 1–2"
  );
  const items = catalog.locator(".folio-day-link");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("Reading sample");
  await expect(items.nth(1)).toContainText("Dated reading note");
  await expect(catalog.getByRole("navigation", { name: "Article pages" })).toContainText(
    "Page 1 of 5"
  );
  await page.screenshot({ path: info.outputPath("articles.png"), fullPage: true });
  await catalog.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/2\/$/);
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("Undated reading note");
  await expect(catalog.locator(".folio-day-date")).toContainText("Undated");
  await page.reload();
  await expect(items).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("articles-page-2.png"), fullPage: true });
  await catalog.getByRole("link", { name: "Previous", exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/$/);
  await expect(items).toHaveCount(2);
  await catalog.getByRole("link", { name: "Tags", exact: true }).click();
  await expect(page).toHaveURL(/\/tags\/$/);
  const tag = page.locator(".folio-tag-pill").filter({ hasText: "study-catalog" });
  await expect(tag).toHaveCount(1);
  await tag.click();
  await expect(page.locator(".folio-tag-detail .folio-day-link")).toHaveCount(2);
  await page.goBack();
  await expect(tag).toBeVisible();

  await page.goto("/archives/");
  await expect(page.locator(".folio-archives-shell .folio-day-link")).toHaveCount(10);
  await expect(
    page.locator(".folio-archives-shell").getByText("Undated", { exact: true }).first()
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("archives.png"), fullPage: true });
  await page
    .locator("footer.folio-footer")
    .getByRole("link", { name: "Articles", exact: true })
    .click();
  await expect(page).toHaveURL(/\/posts\/$/);
  await expect(items).toHaveCount(2);
  await items.first().click();
  await expect(page.getByRole("heading", { name: "Reading sample", exact: true })).toBeVisible();
});

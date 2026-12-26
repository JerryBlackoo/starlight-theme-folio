import { test, expect, choosePalette } from "./helpers";

test("F041 deliberate assertion failure preserves evidence", async ({ page }) => {
  await page.goto("/search/");
  await choosePalette(page, "gray");
  const input = page.getByRole("searchbox", { name: "Search this site", exact: true });
  await input.fill("sum");
  await input.press("Enter");
  await expect(
    page.locator(".folio-search-result-link").filter({ hasText: "Reading sample" })
  ).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue("sum");
  await expect(
    page.getByRole("heading", { name: "Deliberately absent F041 heading", exact: true }),
    "F041_EXPECTED_GATE_PROBE"
  ).toBeVisible({ timeout: 1_000 });
});

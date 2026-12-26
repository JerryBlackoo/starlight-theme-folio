import {
  test,
  expect,
  choosePalette,
  palette,
  capture,
} from "../../../harness/tests/e2e/helpers.ts";

const mode = process.env.FOLIO_HOME_MODE;
if (!mode || !["available", "empty", "inactive", "unconfigured"].includes(mode)) {
  throw new Error("A known original homepage fixture mode is required");
}
const state =
  mode === "inactive" ? "no-active-archive" : mode === "unconfigured" ? "not-configured" : mode;
const values =
  mode === "available"
    ? ["6", "5", "3", "1"]
    : mode === "empty"
      ? ["0", "0", "0", "0"]
      : ["—", "—", "—", "—"];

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
  if (mode === "available") {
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
  await page.locator("#folio-home-updates-heading").scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F011.updates", `${mode}-after-refresh`, { fullPage: false });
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

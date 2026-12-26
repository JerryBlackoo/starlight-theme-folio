// The workflow copies this file into the reviewed F041 harness before running it.
import { createHash } from "node:crypto";
import { test, expect, capture, choosePalette, palette } from "./helpers";

const route = "/fixtures/archive-media/preview/";
const before = process.env.FOLIO_MEDIA_STAGE === "before";
const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

if (before) {
  test("@F010.before the pinned parent has no media preview route", async ({ page }, testInfo) => {
    await page.goto("/fixtures/reading/");
    await choosePalette(page, palette(testInfo));
    const response = await page.goto(route);
    expect(response?.status()).toBe(404);
    await expect(page.locator("[data-folio-archive-media]")).toHaveCount(0);
    await capture(page, testInfo, "F010.media", "before", { fullPage: false });
  });
} else {
  test("@F010.media approved PNG and SVG render and the held asset has no link", async ({
    page,
  }, testInfo) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await choosePalette(page, palette(testInfo));
    const region = page.locator("[data-folio-archive-media]");
    await expect(page.getByRole("heading", { name: "Archive media preview" })).toBeVisible();
    await expect(region.locator("img")).toHaveCount(2);
    const cases = [
      ["Three colored bands", "png", "image/png"],
      ["Rising steps diagram", "svg", "image/svg+xml"],
    ];
    for (const [alt, extension, mediaType] of cases) {
      const image = region.getByRole("img", { name: alt, exact: true });
      await expect(image).toBeVisible();
      await expect
        .poll(() =>
          image.evaluate(element => {
            const img = element as HTMLImageElement;
            return [img.complete, img.naturalWidth, img.naturalHeight];
          })
        )
        .toEqual([true, 240, 120]);
      const src = await image.getAttribute("src");
      const match = /^\/archive-media\/([a-f0-9]{64})\.(png|svg)$/u.exec(src ?? "");
      expect(match?.[2]).toBe(extension);
      const media = await page.request.get(src!);
      expect(media.status()).toBe(200);
      expect(media.headers()["content-type"]).toContain(mediaType);
      const body = await media.body();
      expect(hash(body)).toBe(match?.[1]);
      if (extension === "svg") {
        expect(body.toString("utf8")).toContain("<title>Rising steps</title>");
      }
    }
    const held = region.locator('[data-folio-media-held="not-approved"]');
    await expect(held).toHaveText("Release approval required");
    await expect(held.locator("a, img")).toHaveCount(0);
    const heldSource =
      '<svg height="120" width="240" xmlns="http://www.w3.org/2000/svg">' +
      '<rect fill="#dc2626" height="46" width="92" x="19" y="22"></rect></svg>';
    const withheldPath = "/archive-media/" + hash(Buffer.from(heldSource)) + ".svg";
    const absent = await page.request.get(withheldPath);
    expect(absent.status()).toBe(404);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ).toBeLessThanOrEqual(1);
    await capture(page, testInfo, "F010.media", "ready");

    for (const format of ["PNG", "SVG"]) {
      const link = region.getByRole("link", { name: "Open approved " + format });
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^\/archive-media\/[a-f0-9]{64}\.(?:png|svg)$/u);
      const destination = new URL(href!, page.url()).href;
      await link.click();
      await expect(page).toHaveURL(destination);
      await page.goBack();
      await expect(page).toHaveURL(/\/fixtures\/archive-media\/preview\/$/u);
    }
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
    await expect(held).toHaveText("Release approval required");
    await expect(region.locator("img")).toHaveCount(2);
    await capture(page, testInfo, "F010.media", "reloaded");
  });
}

import { test, expect, capture, choosePalette, palette } from "./helpers";

const notePath = "/fixtures/archive/doc-math/";
const source = "https://archive-reading.example.invalid/";
const before = process.env.FOLIO_LINK_STAGE === "before";

test("@F010.links exact admitted reading links open a local sibling", async ({
  page,
}, testInfo) => {
  const response = await page.goto(notePath);
  expect(response?.status()).toBe(200);
  await choosePalette(page, palette(testInfo));
  const body = page.locator("[data-folio-archive-body]");
  const note = body.getByRole("link", { name: "Open the original observation note", exact: true });
  const destination = before ? source + "note/" : "../doc-note/";
  await expect(note).toHaveAttribute("href", destination);
  await expect(
    body.getByRole("link", { name: "Observation note reference", exact: true })
  ).toHaveAttribute("href", destination);
  await expect(
    body.getByRole("link", { name: "Open the catalog source", exact: true })
  ).toHaveAttribute("href", source + "catalog/");
  await expect(
    body.getByRole("link", { name: "Open the exercise source", exact: true })
  ).toHaveAttribute("href", source + "question/");
  await expect(
    body.getByRole("link", { name: "Open the external reading example", exact: true })
  ).toHaveAttribute(
    "href",
    "https://external-reading.example.invalid/notes/?mode=original#overview"
  );

  await note.scrollIntoViewIfNeeded();
  await capture(page, testInfo, "F010.links", before ? "before" : "ready", { fullPage: false });
  if (before) return;

  await note.click();
  await expect(page).toHaveURL(/\/fixtures\/archive\/doc-note\/$/u);
  await expect(
    page.getByRole("heading", { name: "Plain observation note", exact: true })
  ).toBeVisible();
  await expect(page.locator("[data-folio-archive-body]")).toContainText(
    "Original observation note."
  );
  await capture(page, testInfo, "F010.links", "opened", { fullPage: false });

  await page.goBack();
  await expect(page).toHaveURL(/\/fixtures\/archive\/doc-math\/$/u);
  await body.getByRole("link", { name: "Jump to the matrix" }).click();
  await expect(page).toHaveURL(/#matrix$/u);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
  await expect(note).toHaveAttribute("href", destination);
});

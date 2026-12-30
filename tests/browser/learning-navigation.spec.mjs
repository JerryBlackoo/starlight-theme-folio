// The workflow copies this scenario next to the unchanged, pinned F041 helpers.
import { test, expect, capture, choosePalette, palette } from "./helpers";

const phase = process.env.FOLIO_NAV_PHASE;
if (phase !== "before" && phase !== "after") throw new Error("Declare the navigation phase");
const after = phase === "after";
const destinations = [
  {
    href: "/",
    label: "Home",
    heading: after ? "Your study desk is ready" : "Learning Site Fixture",
  },
  { href: "/fixtures/reading/", label: "Reading sample", heading: "Reading sample" },
  { href: "/posts/", label: "Articles", heading: "Articles" },
  { href: "/categories/", label: "Categories", heading: "Categories" },
  { href: "/tags/", label: "Tags", heading: "Tags" },
  { href: "/archives/", label: "Archives", heading: "Archives" },
  { href: "/search/", label: "Search", heading: null },
];

const mobile = page => page.viewportSize().width < 800;
const sidebar = page => page.locator("#starlight__sidebar");
const toggle = page => page.locator("[data-folio-mobile-menu-toggle]");

async function openNavigation(page) {
  if (mobile(page)) {
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
  }
  await expect(sidebar(page)).toBeVisible();
}

async function noHorizontalOverflow(page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  ).toBeLessThanOrEqual(1);
}

async function visibleHeaderFits(page, info, step) {
  const geometry = await page.locator("[data-folio-header-root]").evaluate(header => {
    const clip = header.querySelector(".title-wrapper").getBoundingClientRect();
    const title = header.querySelector(".site-title");
    const titleBox = title.getBoundingClientRect();
    const titleText = document.createRange();
    titleText.selectNodeContents(title);
    const titleInk = titleText.getBoundingClientRect();
    const links = [...header.querySelectorAll(".folio-site-nav a")]
      .filter(link => link.getClientRects().length > 0)
      .map(link => {
        const rect = link.getBoundingClientRect();
        return { label: link.textContent.trim(), left: rect.left, right: rect.right };
      });
    const controls = [
      ...header.querySelectorAll(
        "[data-answers-toggle], .folio-search-link, [data-folio-theme-trigger]"
      ),
    ]
      .filter(control => control.getClientRects().length > 0)
      .map(control => {
        const rect = control.getBoundingClientRect();
        return { label: control.getAttribute("aria-label"), left: rect.left, right: rect.right };
      });
    return {
      clipLeft: clip.left,
      clipRight: clip.right,
      width: window.innerWidth,
      links,
      controls,
      title: {
        boxLeft: titleBox.left,
        boxRight: titleBox.right,
        textLeft: titleInk.left,
        textRight: titleInk.right,
      },
    };
  });
  await info.attach(step, {
    body: Buffer.from(JSON.stringify(geometry, null, 2)),
    contentType: "application/json",
  });
  expect(
    geometry.links.filter(
      link => link.left < geometry.clipLeft - 1 || link.right > geometry.clipRight + 1
    ),
    "Visible navigation labels must fit inside the real clipping container"
  ).toEqual([]);
  expect(
    geometry.controls.filter(control => control.left < -1 || control.right > geometry.width + 1),
    "Visible reading controls must fit inside the viewport"
  ).toEqual([]);
  if (after && geometry.width >= 800) {
    expect(geometry.title.textLeft).toBeGreaterThanOrEqual(
      Math.max(geometry.title.boxLeft, geometry.clipLeft) - 1
    );
    expect(
      geometry.title.textRight,
      "Retain the full desktop application title"
    ).toBeLessThanOrEqual(Math.min(geometry.title.boxRight, geometry.clipRight) + 1);
  }
}

test("@F012.navigation actual destinations, current state and history", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await choosePalette(page, palette(info));
  await expect(page.locator("[data-folio-header-root]")).toHaveCount(1);
  const headerLabels = after
    ? ["Reading sample", "Categories", "Tags", "Archives"]
    : ["Reading sample", "Categories"];
  await expect(page.locator(".folio-site-nav a")).toHaveText(headerLabels);
  if (mobile(page)) await expect(page.locator(".folio-site-nav")).toBeHidden();
  else await expect(page.locator(".folio-site-nav")).toBeVisible();
  await capture(page, info, `F012.${phase}`, "home");
  if (after) {
    // The integrated homepage is a splash layout; its real destinations remain
    // available from the feature cards, header and footer. Reading keeps the drawer.
    await expect(sidebar(page)).not.toBeVisible();
    await page.goto("/fixtures/reading/");
  }
  await openNavigation(page);
  const expected = after ? destinations : destinations.slice(0, 2);
  await expect(sidebar(page).locator("a")).toHaveText(expected.map(item => item.label));
  await expect(
    sidebar(page).getByRole("link", { name: after ? "Reading sample" : "Home", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await capture(page, info, `F012.${phase}`, "navigation-open", { fullPage: false });
  if (mobile(page)) {
    // Exercise keyboard activation, tab order and Escape with the real existing drawer.
    await toggle(page).focus();
    await page.keyboard.press("Tab");
    await expect(sidebar(page).getByRole("link", { name: "Home", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle(page)).toHaveAttribute("aria-expanded", "false");
    await expect(toggle(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
  }

  if (!mobile(page)) {
    for (const label of headerLabels) {
      const destination = destinations.find(item => item.label === label);
      await page.goto("/");
      await page.locator(".folio-site-nav").getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(url => url.pathname === destination.href);
      await expect(
        page.getByRole("heading", { name: destination.heading, exact: true })
      ).toBeVisible();
      await expect(
        page.locator(".folio-site-nav").getByRole("link", { name: label, exact: true })
      ).toHaveAttribute("aria-current", "page");
      if (label === "Tags" || label === "Archives")
        await capture(page, info, `F012.${phase}`, `header-${label.toLowerCase()}`);
    }
  }

  const sidebarDestinations = after
    ? expected.filter(item => item.href !== "/fixtures/reading/")
    : expected.slice(1);
  const sidebarOrigin = after ? "/fixtures/reading/" : "/";
  for (const destination of sidebarDestinations) {
    await page.goto(sidebarOrigin);
    await openNavigation(page);
    await sidebar(page).getByRole("link", { name: destination.label, exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === destination.href);
    await expect(page.locator("[data-folio-header-root]")).toHaveCount(1);
    if (destination.heading) {
      await expect(
        page.getByRole("heading", { name: destination.heading, exact: true })
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("searchbox", { name: "Search this site", exact: true })
      ).toBeVisible();
    }
    if (destination.href === "/fixtures/reading/") {
      if (mobile(page)) await openNavigation(page);
      await expect(
        sidebar(page).getByRole("link", { name: destination.label, exact: true })
      ).toHaveAttribute("aria-current", "page");
      if (mobile(page)) await page.keyboard.press("Escape");
    }
    if (!mobile(page) && headerLabels.includes(destination.label)) {
      const current = page.locator(`.folio-site-nav a[href="${destination.href}"]`);
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAttribute("aria-current", "page");
    }
    await noHorizontalOverflow(page);
    await capture(
      page,
      info,
      `F012.${phase}`,
      destination.label.toLowerCase().replaceAll(" ", "-")
    );
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", palette(info));
    await expect(page).toHaveURL(url => url.pathname === destination.href);
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === sidebarOrigin);
  }

  if (after) {
    await page.goto("/categories/");
    const footer = page.locator("footer.folio-footer");
    for (const { href, label } of destinations) {
      await expect(footer.getByRole("link", { name: label, exact: true })).toHaveAttribute(
        "href",
        href
      );
    }
    await footer.getByRole("link", { name: "Tags", exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === "/tags/");
  }
});

test("@F012.navigation search shortcut, input and compact TOC", async ({ page }, info) => {
  await page.goto("/fixtures/reading/");
  await choosePalette(page, palette(info));
  await page.keyboard.press("Control+k");
  await expect(page).toHaveURL(
    url =>
      url.pathname.replace(/\/$/u, "") === "/search" &&
      url.search === "" &&
      ["", "#folio-search-input"].includes(url.hash)
  );
  const input = page.getByRole("searchbox", { name: "Search this site", exact: true });
  if (phase === "after") await expect(input).toBeFocused();
  await input.fill("sum");
  await input.press("Enter");
  const result = page.locator(".folio-search-result-link").filter({ hasText: "Reading sample" });
  await expect(result).toHaveCount(1);
  await capture(page, info, `F012.${phase}`, "search-results");
  await result.click();
  await expect(page).toHaveURL(/\/fixtures\/reading\/?$/);
  if (mobile(page)) {
    await page.mouse.wheel(0, 600);
    const summary = page.locator("#starlight__on-this-page--mobile");
    await expect(summary).toBeVisible();
    await summary.click();
    await expect(page.locator("#starlight__mobile-toc")).toHaveAttribute("open", "");
    await capture(page, info, `F012.${phase}`, "toc-open", { fullPage: false });
    await page.keyboard.press("Escape");
    await expect(page.locator("#starlight__mobile-toc")).not.toHaveAttribute("open", /.*/);
    await expect(summary).toBeFocused();
  }
});

test("@F012.navigation widths around the real shell breakpoints", async ({ page }, info) => {
  test.skip(
    info.project.name !== "desktop-light",
    "One explicit boundary sweep; four palettes above"
  );
  test.setTimeout(60_000);
  for (const width of [360, 799, 800, 1151, 1152, 1279, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await choosePalette(page, "gray");
    await noHorizontalOverflow(page);
    if (after) {
      await expect(sidebar(page)).not.toBeVisible();
      for (const item of destinations) {
        await expect(
          page.locator("footer.folio-footer").getByRole("link", { name: item.label, exact: true })
        ).toHaveAttribute("href", item.href);
      }
    } else {
      await openNavigation(page);
      for (const item of destinations.slice(0, 2)) {
        await expect(
          sidebar(page).getByRole("link", { name: item.label, exact: true })
        ).toBeVisible();
      }
      if (width < 800) await page.keyboard.press("Escape");
    }
    const nav = page.locator(".folio-site-nav");
    if (after && width < 1152) {
      await expect(nav).toBeHidden();
    } else if (width >= 1152) {
      await expect(nav).toBeVisible();
      const geometry = await nav.evaluate(element => {
        const clip = element.closest(".title-wrapper").getBoundingClientRect();
        return [...element.querySelectorAll("a")].map(anchor => {
          const rect = anchor.getBoundingClientRect();
          return { inside: rect.left >= clip.left && rect.right <= clip.right, width: rect.width };
        });
      });
      expect(geometry.every(item => item.inside && item.width > 0)).toBe(true);
    }
    await capture(page, info, `F012.${phase}`, `width-${width}`, { fullPage: false });

    // Reading adds the answer controls and compact TOC that are absent on Home.
    await page.goto("/fixtures/reading/");
    await expect(page.locator("[data-answers-toggle]")).toBeVisible();
    await noHorizontalOverflow(page);
    if (after) {
      await openNavigation(page);
      for (const item of destinations) {
        await expect(
          sidebar(page).getByRole("link", { name: item.label, exact: true })
        ).toBeVisible();
      }
      if (width < 800) await page.keyboard.press("Escape");
    }
    await capture(page, info, `F012.${phase}`, `reading-width-${width}`, { fullPage: false });
    await visibleHeaderFits(page, info, `reading-header-geometry-${width}`);
    if (width === 800 || width === 1151) {
      await page.mouse.wheel(0, 600);
      const summary = page.locator("#starlight__on-this-page--mobile");
      await expect(summary).toBeVisible();
      await summary.click();
      await expect(page.locator("#starlight__mobile-toc")).toHaveAttribute("open", "");
      await capture(page, info, `F012.${phase}`, `reading-toc-width-${width}`, { fullPage: false });
      await page.keyboard.press("Escape");
      await expect(page.locator("#starlight__mobile-toc")).not.toHaveAttribute("open", /.*/);
      await expect(summary).toBeFocused();
    }
  }
});

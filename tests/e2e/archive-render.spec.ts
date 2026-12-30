// The workflow copies this exact file into the authenticated F041 harness.
// Capture/traffic controls remain the unchanged helpers from that fixed commit.
import { test, expect, capture, choosePalette, palette } from "./helpers";
import { readFile } from "node:fs/promises";

const before = process.env.FOLIO_RENDER_STAGE === "before";
const mathPath = "/fixtures/archive/doc-math/";
const leafPath = "depth-fixture/level-two/level-three/level-four";
const nestedNotePath = `/${leafPath}/deep-note/`;
const readingPath = "/fixtures/reading/";
const readingQuestion = "What is the sum of two and three?";
const readingAnswerStart = /the sum is/iu;

if (before) {
  test("@F009.before the original parent has no archive reading route", async ({
    page,
  }, testInfo) => {
    await page.goto("/fixtures/reading/");
    await choosePalette(page, palette(testInfo));
    const response = await page.goto(mathPath);
    expect(response?.status()).toBe(404);
    await expect(page.locator("[data-folio-archive-document]")).toHaveCount(0);
    await capture(page, testInfo, "F009.before", "absent-route");
  });
} else {
  test("@F009.render actual pinned note, MathML, code, navigation and withheld states", async ({
    page,
    context,
  }, testInfo) => {
    test.setTimeout(90_000);
    const receipt = JSON.parse(await readFile(".astro/archive-render-receipt.json", "utf8"));
    expect(receipt.activation).toBe("ACTIVATED");
    expect(receipt.currentUnchanged).toBe(true);
    expect(receipt.pin.manifestSha256).toBe(
      "77125b79fd6394b3a7e82c5454fb1f44dff407fcb827559a4d7ad436259360b2"
    );
    await page.goto(mathPath);
    await choosePalette(page, palette(testInfo));
    const archiveDocument = page.locator('[data-folio-archive-document="doc-math"]');
    const body = archiveDocument.locator("[data-folio-archive-body]");
    await expect(
      page.getByRole("heading", { name: "Arithmetic and matrix notes", exact: true })
    ).toBeVisible();
    await expect(archiveDocument).toContainText(receipt.pin.manifestSha256);
    await expect(archiveDocument).toContainText(
      "0f8769a3e8e61c4680b662c01f00cd8311d08f2a0aa827438e45799fb9ee5dfd"
    );
    await expect(body.locator("math")).toHaveCount(6);
    await expect(body.locator("math mtable")).toHaveCount(2);
    await expect(body.locator(".katex-html, iframe, img")).toHaveCount(0);
    // Astro emits the existing CodeBlock initializer once at its first use.
    // The renderer unit test separately rejects scripts in every imported HTML
    // part; only this bundled application module belongs in the finished body.
    const applicationCodeScript = body.locator("script");
    await expect(applicationCodeScript).toHaveCount(1);
    await expect(applicationCodeScript).toHaveAttribute("type", "module");
    await expect(applicationCodeScript).toHaveAttribute(
      "src",
      /^\/_astro\/CodeBlock\.astro_astro_type_script_index_0_lang\.[A-Za-z0-9_-]+\.js$/u
    );
    await expect(applicationCodeScript).toHaveText("");
    const tex = await body.locator('annotation[encoding="application/x-tex"]').allTextContents();
    expect(tex).toContain("(x+1)^2=x^2+2x+1");
    expect(tex.some(value => value.includes("\\begin{pmatrix}"))).toBe(true);
    expect(tex.some(value => value.includes("\\begin{cases}"))).toBe(true);
    await expect(body.locator(".folio-table-wrap table")).toHaveCount(1);
    await expect(body.locator("table tr")).toHaveCount(3);
    await expect(body.locator("[data-folio-code]")).toHaveCount(2);
    await expect(body).toContainText("flowchart LR");
    await expect(body.getByRole("heading", { name: "Final note", exact: true })).toBeVisible();
    await expect(page.locator("footer.folio-footer")).toContainText("Powered by Starlight Folio");
    // Force all real body sections through the viewport, then capture at the
    // declared origin. No crop, masking or CSS rendering override is applied.
    await body.getByRole("heading", { name: "Final note", exact: true }).scrollIntoViewIfNeeded();
    await expect(body.getByRole("heading", { name: "Final note", exact: true })).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await expect
      .poll(() => page.evaluate(() => ({ x: scrollX, y: scrollY })))
      .toEqual({ x: 0, y: 0 });
    await capture(page, testInfo, "F009.render", "math-note");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ).toBeLessThanOrEqual(1);
    await body.getByRole("link", { name: "Jump to the matrix", exact: true }).click();
    await expect(page).toHaveURL(/#matrix$/u);
    await expect(body.getByRole("heading", { name: "Matrix", exact: true })).toBeInViewport();
    const code = body.locator("[data-folio-code]").first();
    await code.scrollIntoViewIfNeeded();
    await expect(code).toBeInViewport();
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: "http://127.0.0.1:4173",
    });
    const copy = code.locator("[data-folio-copy]");
    await copy.click();
    await expect(copy).toHaveClass(/\bis-copied\b/u);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "const add = (a: number, b: number) => a + b;\nconsole.log(add(2, 3));"
    );
    await capture(page, testInfo, "F009.render", "code-after-copy", { fullPage: false });
    await expect(copy).toHaveClass(/\bis-copied\b/u);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", palette(testInfo));
    await expect(body.locator("math")).toHaveCount(6);
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await expect
      .poll(() => page.evaluate(() => ({ x: scrollX, y: scrollY })))
      .toEqual({ x: 0, y: 0 });
    await capture(page, testInfo, "F009.render", "reloaded");
    await archiveDocument
      .getByRole("link", { name: "Plain observation note", exact: true })
      .click();
    await expect(page).toHaveURL(/\/fixtures\/archive\/doc-note\/$/u);
    await expect(page.locator("[data-folio-archive-body]")).toContainText(
      "$x^2$ and **two asterisks**"
    );
    await expect(page.locator("[data-folio-archive-body] math")).toHaveCount(0);
    await capture(page, testInfo, "F009.render", "plain-note");
    for (const [label, id, reason, phase] of [
      ["Catalog entry", "doc-catalog", "metadata_only", "catalog-only"],
      [
        "Reading permission unavailable",
        "doc-no-parse",
        "parse-body-not-permitted",
        "parse-withheld",
      ],
      ["Registered exercise", "doc-question", "question-structure-required", "question-withheld"],
    ]) {
      await page
        .getByRole("navigation", { name: "Synthetic archive pages" })
        .getByRole("link", { name: label!, exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`/fixtures/archive/${id}/$`));
      await expect(page.locator(`[data-folio-archive-unavailable="${reason}"]`)).toBeVisible();
      await expect(page.locator("[data-folio-archive-body]")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText("Answer: five");
      await expect(page.locator("body")).not.toContainText("This body must not be rendered");
      await capture(page, testInfo, "F009.render", phase!);
    }
    await page.goto("/search/");
    const search = page.getByRole("searchbox", { name: "Search this site", exact: true });
    // Enumerate the actual built index using Pagefind's public null-query API.
    // Search terms can yield fuzzy matches in the existing reading sample, so
    // absence of an archive URL is the contract, not zero unrelated results.
    const indexRecords = await page.evaluate(async () => {
      type RecordData = {
        url: string;
        content: string;
        excerpt: string;
        meta: Record<string, unknown>;
        [key: string]: unknown;
      };
      const bundle = "/pagefind/pagefind.js";
      const pagefind = await import(bundle);
      await pagefind.init();
      const result = await pagefind.search(null);
      if (result.results.length > 64) throw new Error("Unexpected synthetic index size");
      const pages: RecordData[] = await Promise.all(
        result.results.map((row: { data: () => Promise<RecordData> }) => row.data())
      );
      return pages;
    });
    // Keep complete raw records before asserting, including on a rejected run.
    await testInfo.attach("built-search-index-raw-records", {
      body: Buffer.from(JSON.stringify(indexRecords, null, 2)),
      contentType: "application/json",
    });
    for (const record of indexRecords) {
      expect(typeof record.url).toBe("string");
      expect(typeof record.content).toBe("string");
      expect(typeof record.excerpt).toBe("string");
      expect(record.meta).toBeTruthy();
      expect(typeof record.meta).toBe("object");
    }
    const indexedUrls = indexRecords
      .map(row => new URL(row.url, "http://127.0.0.1:4173").pathname)
      .sort();
    // Exact original public fixtures, including the catalog and nested note additions.
    expect(indexedUrls).toEqual([
      nestedNotePath,
      "/fixtures/catalog-archive-alpha/",
      "/fixtures/catalog-archive-beta/",
      "/fixtures/catalog-dated/",
      "/fixtures/catalog-undated/",
      "/fixtures/reading/",
    ]);
    const indexedPayload = JSON.stringify(indexRecords)
      .replace(/<[^>]*>/gu, "")
      .replace(/\\[nrt]/gu, " ")
      .replace(/\s+/gu, " ")
      .toLowerCase();
    expect(indexedPayload).toContain("what is the sum of two and three");
    expect(indexedPayload).toContain("write a short question that distinguishes a definition");
    expect(indexedPayload).toContain("write the prerequisite in one sentence");
    expect(indexedPayload).toContain("mark the first unfamiliar step");
    const nestedRecord = indexRecords.find(
      entry => new URL(entry.url, "http://127.0.0.1:4173").pathname === nestedNotePath
    );
    expect(nestedRecord?.content).toContain("distinguishes a definition");
    expect(nestedRecord?.content).not.toContain("depth-fixture");
    expect(nestedRecord?.excerpt).not.toContain("depth-fixture");
    const readingRecord = indexRecords.find(
      entry => new URL(entry.url, "http://127.0.0.1:4173").pathname === readingPath
    );
    expect(readingRecord?.content).toContain(readingQuestion);
    expect(readingRecord?.content).not.toMatch(readingAnswerStart);
    expect(readingRecord?.excerpt).not.toMatch(readingAnswerStart);
    expect(indexedPayload).not.toContain("the sum is five");
    process.stdout.write(
      `F030_SEARCH_FOLDED_ANSWER ${JSON.stringify({
        project: testInfo.project.name,
        questionPresent: readingRecord?.content.includes(readingQuestion),
        answerPrefixInContent: readingAnswerStart.test(readingRecord?.content ?? ""),
        answerPrefixInExcerpt: readingAnswerStart.test(readingRecord?.excerpt ?? ""),
      })}\n`
    );
    for (const excluded of [
      receipt.pin.manifestSha256,
      "0f8769a3e8e61c4680b662c01f00cd8311d08f2a0aa827438e45799fb9ee5dfd",
      "a683f1098b8614832fa0938293991e3554e3c55fc217b80d9620d11669362c98",
      "Arithmetic and matrix notes",
      "This is an original note, not a registered exercise.",
      "The source stays readable as code; no diagram script is loaded.",
      "Original observation note.",
      "two asterisks",
      "No registered questions are supplied for this note.",
      "This body must not be rendered without its parse grant.",
      "Compute two plus three.",
      "Answer: five.",
      "const add =",
      "flowchart LR",
    ]) {
      expect(indexedPayload).not.toContain(excluded.toLowerCase());
    }
    const queryChecks = [];
    for (const query of [
      "original-render-v1",
      "piecewise",
      "asterisks",
      receipt.pin.manifestSha256,
    ]) {
      await search.fill(query);
      await search.press("Enter");
      await expect(page).toHaveURL(url => url.searchParams.get("q") === query);
      await expect(page.locator("#folio-search-status")).toHaveText(/^\d+ results \(\d+ ms\)$/u);
      await expect(
        page.locator('.folio-search-result-link[href^="/fixtures/archive/"]')
      ).toHaveCount(0);
      const urls = await page
        .locator(".folio-search-result-link")
        .evaluateAll(links =>
          links.map(link => new URL(link.getAttribute("href")!, location.origin).pathname)
        );
      expect(urls.every(url => indexedUrls.includes(url))).toBe(true);
      if (query === "original-render-v1") {
        expect([...urls].sort()).toEqual([nestedNotePath, "/fixtures/reading/"]);
      }
      queryChecks.push({ query, urls });
    }
    await search.fill("piecewise");
    await search.press("Enter");
    await expect(page).toHaveURL(url => url.searchParams.get("q") === "piecewise");
    await expect(page.locator("#folio-search-status")).toHaveText(/^0 results \(\d+ ms\)$/u);
    await expect(page.locator("#folio-search-empty")).toBeVisible();
    await expect(page.locator(".folio-search-result-link")).toHaveCount(0);
    await capture(page, testInfo, "F009.render", "search-excluded", { fullPage: false });

    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(page).toHaveURL(url => !url.searchParams.has("q"));
    const filters = page.locator(".folio-search-filter-details");
    await expect(filters).toBeVisible();
    if (!(await filters.evaluate(element => (element as HTMLDetailsElement).open))) {
      await filters.locator("summary").click();
    }
    const tree = page.locator(".folio-search-cat-tree");
    const leaf = tree.locator(`[data-filter-group="category"][data-filter-value="${leafPath}"]`);
    const opened = ["Nested samples", "Research collection", "Notes collection"];
    for (const name of opened) {
      const toggle = tree.getByRole("button", { name, exact: true });
      await expect(toggle).toBeVisible();
      await expect(leaf).toBeHidden();
      await toggle.press("Enter");
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    }
    await expect(leaf).toBeVisible();
    const layout = await leaf.evaluate(element => {
      let depth = 0;
      for (let node = element.parentElement; node; node = node.parentElement) {
        if (node.classList.contains("folio-search-cat-branch")) depth++;
      }
      return {
        label: element.querySelector(".folio-search-chip-label")?.textContent ?? null,
        fallback: element.parentElement?.classList.contains("folio-search-filter-chips") ?? false,
        depth,
      };
    });
    expect(layout).toEqual({ label: "Leaf collection", fallback: false, depth: 3 });
    await capture(page, testInfo, "F009.render", "search-tree-expanded", { fullPage: false });

    await leaf.press("Enter");
    await expect(leaf).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(url => !url.searchParams.has("q"));
    const matches = page.locator(".folio-search-result-link");
    await expect(matches).toHaveCount(1);
    await expect(matches.first()).toHaveAttribute("href", nestedNotePath);
    const resultExcerpt = page.locator(".folio-search-result-excerpt");
    await expect(resultExcerpt).toContainText("distinguishes a definition");
    await expect(resultExcerpt).not.toContainText("depth-fixture");
    await capture(page, testInfo, "F009.render", "search-tree-selected", { fullPage: false });

    const samplesToggle = tree.getByRole("button", { name: "Synthetic samples", exact: true });
    const reading = tree.locator(
      '[data-filter-group="category"][data-filter-value="fixtures/reading"]'
    );
    await expect(reading).toBeHidden();
    await samplesToggle.press("Enter");
    await expect(samplesToggle).toHaveAttribute("aria-expanded", "true");
    await expect(reading).toBeVisible();

    const matchingPaths = () =>
      matches.evaluateAll(links =>
        links.map(link => new URL(link.getAttribute("href")!, location.origin).pathname).sort()
      );
    await reading.press("Enter");
    await expect(leaf).toHaveAttribute("aria-pressed", "true");
    await expect(reading).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(url => !url.searchParams.has("q"));
    await expect.poll(matchingPaths).toEqual([nestedNotePath, readingPath]);
    const union = await matchingPaths();
    await capture(page, testInfo, "F009.render", "search-category-union", { fullPage: false });

    await leaf.press("Enter");
    await expect(leaf).toHaveAttribute("aria-pressed", "false");
    await expect(reading).toHaveAttribute("aria-pressed", "true");
    await expect.poll(matchingPaths).toEqual([readingPath]);
    const retained = await matchingPaths();
    const readingExcerpt = page.locator(".folio-search-result-excerpt");
    await expect(readingExcerpt).toContainText(readingQuestion);
    await expect(readingExcerpt).not.toContainText(readingAnswerStart);
    await capture(page, testInfo, "F009.render", "search-category-retained", { fullPage: false });

    await reading.press("Enter");
    await expect(reading).toHaveAttribute("aria-pressed", "false");
    await expect(matches).toHaveCount(0);
    await expect(page.locator("#folio-search-status")).toHaveText("");
    const rootToggle = tree.getByRole("button", { name: "Nested samples", exact: true });
    await rootToggle.press("Enter");
    await expect(rootToggle).toHaveAttribute("aria-expanded", "false");
    await expect(leaf).toBeHidden();
    const categoryReceipt = { project: testInfo.project.name, opened, ...layout, union, retained };
    process.stdout.write(`F030_SEARCH_CATEGORY_TREE ${JSON.stringify(categoryReceipt)}\n`);
    await testInfo.attach("built-search-index-and-query-results", {
      body: Buffer.from(JSON.stringify({ indexedUrls, queryChecks }, null, 2)),
      contentType: "application/json",
    });
    await testInfo.attach("build-activation-receipt", {
      path: ".astro/archive-render-receipt.json",
      contentType: "application/json",
    });
  });
}

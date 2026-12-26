import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { unified } from "@astrojs/markdown-remark";
import folio from "starlight-theme-folio";

export default defineConfig({
  site: "https://learning.example.invalid",
  scopedStyleStrategy: "where",
  trailingSlash: "always",
  markdown: { processor: unified({}) },
  integrations: [
    starlight({
      title: "Learning Site Fixture",
      description: "Original practice samples for checking a private learning-site application.",
      defaultLocale: "root",
      locales: { root: { label: "English", lang: "en" } },
      sidebar: [
        { label: "Home", slug: "" },
        { label: "Reading sample", slug: "fixtures/reading" },
      ],
      plugins: [
        folio({
          prefs: true,
          answers: true,
          print: true,
          search: "page",
          archives: true,
          tags: true,
          mindmap: true,
          categories: {
            tree: [{ path: "fixtures", name: "Synthetic samples" }],
            onUncategorized: "error",
          },
          nav: [
            { href: "/fixtures/reading/", label: "Reading sample" },
            { href: "/categories/", label: "Categories" },
          ],
          footer: {
            brand: { label: "Learning Site Fixture", href: "/" },
            poweredBy: true,
            analytics: false,
            links: [
              { href: "/archives/", label: "Archives" },
              { href: "/tags/", label: "Tags" },
            ],
          },
          seo: {
            robots: { extraRules: ["User-agent: *", "Disallow: /"] },
            rss: false,
          },
          geo: { rawMarkdown: false, llms: false, mcp: false },
        }),
      ],
    }),
  ],
});

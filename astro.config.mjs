import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { unified } from "@astrojs/markdown-remark";
import folio from "starlight-theme-folio";
import {
  learningFooterLinks,
  learningHeaderLinks,
  learningSidebarLinks,
} from "./src/config/learning-navigation.mjs";

import { learningReaderAppearance } from "./src/config/learning-reader-appearance.mjs";

const applicationOnlyPaths = ["posts", "mistakes"];
const includeAssignmentFixtures = process.env.FOLIO_CATEGORY_ASSIGNMENT_FIXTURE === "1";
const assignmentFixturePaths = includeAssignmentFixtures ? ["others", "unassigned-fixture"] : [];
const catalog =
  process.env.FOLIO_ARTICLE_FIXTURE === "empty"
    ? { contentPrefix: "empty-catalog-fixture" }
    : { skipTopLevel: [...applicationOnlyPaths, "depth-fixture", ...assignmentFixturePaths] };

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
      locales: {
        root: { label: "English", lang: "en" },
        ...(process.env.FOLIO_HOME_MODE === "available"
          ? { "zh-cn": { label: "简体中文", lang: "zh-CN" } }
          : {}),
      },
      sidebar: learningSidebarLinks,
      customCss: ["./src/styles/learning-navigation.css"],
      plugins: [
        folio({
          ...learningReaderAppearance,
          answers: true,
          print: true,
          search: "page",
          archives: catalog,
          tags: catalog,
          mindmap: true,
          categories: {
            defaultOpen: false,
            tree: [
              {
                path: "fixtures",
                name: "Synthetic samples",
                children: [
                  { path: "reading", name: "Reading samples" },
                  { path: "practice", name: "Practice samples" },
                  { path: "empty-sample", name: "Empty sample" },
                ],
              },
              {
                path: "depth-fixture",
                name: "Nested samples",
                children: [
                  {
                    path: "level-two",
                    name: "Research collection",
                    children: [
                      {
                        path: "level-three",
                        name: "Notes collection",
                        children: [{ path: "level-four", name: "Leaf collection" }],
                      },
                    ],
                  },
                ],
              },
              ...(includeAssignmentFixtures
                ? [
                    { path: "others", name: "Other study notes" },
                    {
                      path: "topic-review",
                      name: "Topic review",
                      children: [
                        {
                          path: "first",
                          name: "First topic",
                          additionalDocs: ["fixtures/reading"],
                        },
                        {
                          path: "second",
                          name: "Second topic",
                          additionalDocs: ["fixtures/reading"],
                        },
                      ],
                    },
                  ]
                : []),
            ],
            // Keep application-owned article and mistake views outside document categories.
            skipTopLevel: applicationOnlyPaths,
            onUncategorized: includeAssignmentFixtures ? "off" : "error",
          },
          nav: learningHeaderLinks,
          footer: {
            brand: { label: "Learning Site Fixture", href: "/" },
            poweredBy: true,
            analytics: false,
            links: learningFooterLinks,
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

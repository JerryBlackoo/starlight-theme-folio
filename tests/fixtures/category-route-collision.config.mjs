import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  integrations: [
    starlight({
      title: "Category route collision fixture",
      plugins: [
        folio({
          categories: {
            tree: [{ path: "Exam Notes" }, { path: "exam_notes" }],
            onUncategorized: "off",
          },
        }),
      ],
    }),
  ],
});

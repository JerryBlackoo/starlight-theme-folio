import { defineCollection } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { learningDocsSchema } from "./lib/learning-content-schema";

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: learningDocsSchema,
  }),
};

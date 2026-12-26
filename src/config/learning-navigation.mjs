/** Existing application routes shared by the theme's navigation surfaces. */
export const learningRoutes = Object.freeze({
  home: Object.freeze({ href: "/", label: "Home" }),
  reading: Object.freeze({ href: "/fixtures/reading/", label: "Reading sample" }),
  articles: Object.freeze({ href: "/posts/", label: "Articles" }),
  categories: Object.freeze({ href: "/categories/", label: "Categories" }),
  tags: Object.freeze({ href: "/tags/", label: "Tags" }),
  archives: Object.freeze({ href: "/archives/", label: "Archives" }),
  search: Object.freeze({ href: "/search/", label: "Search" }),
});

// Home and Search already have dedicated controls in the existing header.
export const learningHeaderLinks = [
  learningRoutes.reading,
  learningRoutes.categories,
  learningRoutes.tags,
  learningRoutes.archives,
];

export const learningSidebarLinks = Object.values(learningRoutes).map(({ href, label }) => ({
  label,
  link: href,
}));

// The theme's splash pages omit the reading sidebar; keep every route reachable there.
export const learningFooterLinks = Object.values(learningRoutes);

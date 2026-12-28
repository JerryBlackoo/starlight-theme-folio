# Multi-level categories

> Status: finalized. The theme provides category pages and sidebar grouping; the category data belongs to the site.

English | [中文](categories.md)

## Data shape

The site owns a tree of at most three levels; `path` matches the content directory:

```ts
export type CategoryNode = {
  name?: string;
  path: string;
  additionalDocs?: string[];
  children?: CategoryNode[];
};
```

## Routes

| URL | Contents |
| --- | --- |
| `/categories` | Top-level category cards |
| `/categories/{l1}` | Collapsible subcategory blocks plus direct articles |
| `/categories/{l1}/{l2}` | Same, one level deeper |
| `/categories/{l1}/{l2}/{l3}` | Leaf category article list |

## Generation rules

- The document ID's directory segments determine the primary category by **longest-prefix matching**. A node can list document IDs in `additionalDocs` to include them as additional members. All entries link to the original route. An ancestor counts each distinct document once.
- The `/categories` index renders a masonry grid of mutually exclusive `CategoryCard` panels (showing up to 8 subcategory pills when children exist, otherwise up to 4 latest articles, with two-line counts).
- Branch pages render a semantic `<h1>`, sort posts newest-first, and compose `CategorySubTree` (L2 collapsible groups, L3 1/2/3-column bordered grids, L4+ nested details with clickable branch headings) alongside `PostRows` (compact date-grouped rows with an `ink` "Latest" badge and graceful handling for undated docs).
- `categories.defaultOpen` controls the initial state of subcategory groups, including nested groups, on page load and reload. The default is expanded. Set it to `false` to start collapsed. Expand all and Collapse all remain available.
- Category pages stay out of the search index (`pagefind: false`) and add no duplicate entry beyond the sitemap.

## Sidebar

- Groups come from the same tree and are collapsible; entries sort by `pubDatetime` descending, with missing values treated as 0 and pushed last. The generated sidebar matches `additionalDocs` against the scanned document paths. For localized content, point the scan at the applicable content root.
- Skip `_`-prefixed files, `draft: true`, and empty categories.
- Group and entry labels go through `t()` or the site's `translations`; the theme never hardcodes Chinese.

## Constraints

- The theme ships no concrete category names or site routes; the `categories` option receives the tree exported by the site.
- Category pages and the sidebar must consume the same tree; never keep two copies.
- Legacy redirects belong to the site; the theme generates no redirect table.

## Acceptance

- Build one page per level; breadcrumbs and highlighting are correct.
- A document can appear in several configured categories. Each category lists it once, and a shared ancestor counts it once.
- Category page HTML contains no `data-pagefind-body`.

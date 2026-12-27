# Configuration

> Every option and default lives in [`../reference/options.en.md`](../reference/options.en.md).

English | [中文](configuration.md)

## Minimal config

```ts
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "Docs",
      plugins: [folio({})],
    }),
  ],
});
```

## Option groups

| Group | Key options | Purpose |
| --- | --- | --- |
| Appearance | `accents` | The four schemes: gray / green / cream / dark |
| Reader settings | `prefs` | Width, columns, header area, fonts, font size, paragraph spacing |
| Answer folding | `answers` | `data-answer` styling, three-state toolbar toggle, end appendix |
| Print | `print` | Injects the `/print/[...slug]` route |
| Encryption | `encrypted` | Opt-in client unlock runtime for `EncryptedContent` |
| Search | `search` | `page` (default) or `native` |
| Categories | `categories` | Multi-level category tree, pages, and sidebar grouping |
| Navigation & footer | `nav` / `footer` | Header entries and footer copyright, links, and social slots |
| Language | `langPref` | Redirect only when the user has chosen a language |
| Markdown | `markdown` | include / highlight / abbreviations / image zoom / figure math / Mermaid |
| Large documents | `perf` | Prose selector patch, `content-visibility`, KaTeX output, image attributes |
| Build enhancements | `build` | OG cards, externalized data-store, and inline SVG optimisation |

## Multilingual

```ts
starlight({
  defaultLocale: "root",
  locales: {
    root: { label: "English", lang: "en" },
    zh: { label: "简体中文", lang: "zh-CN" },
  },
  plugins: [folio({ langPref: true })],
});
```

The theme ships en / zh-CN copy; content mirroring and sidebar `translations` belong to the site.

## Fonts

Chinese and Western fonts are chosen separately from the "Fonts" group of the reader settings panel; the built-in default is `{ cjk: 'hei', latin: 'mono' }`. A non-empty `cjk` / `latin` array replaces that group's built-in list. The custom example below explicitly selects its registered `zhi-song` / `mono` entries; local font files must be woff2:

```ts
folio({
  fonts: {
    default: { cjk: "zhi-song", latin: "mono" },
    cjk: [{ id: "zhi-song", label: "霞鹜新致宋", stack: "'Folio ZhiSong', 'Songti SC', serif", woff2: "assets/fonts/zhi-song.woff2" }],
    latin: [{ id: "mono", label: "等宽", stack: "'Folio Maple Mono', ui-monospace, monospace", woff2: "assets/fonts/maple-mono.woff2" }],
  },
});
```

- Drop the `woff2` field to use a system stack only, with zero extra bytes.
- Code and kbd always use the mono stack and ignore the Western choice.
- Every `woff2` path must end in `.woff2`, otherwise startup fails.

## Build enhancements and large documents

Enable the prose selector patch and post-build passes as needed:

```ts
folio({
  perf: {
    prosePatch: "apply",
    contentVisibility: true,
    headingLinks: false,
    katexOutput: "html",
    imageAttrs: true,
  },
  build: {
    og: { outDir: "dist/og", scale: 0.75, concurrency: 4 },
    dataStore: "auto",
    optimizeSvg: true,
  },
});
```

## Wrapping components and route conflicts

- To attach site-specific scripts (such as deferred analytics on the demo site), wrap `starlight-theme-folio/components/Footer.astro` in `starlight({ components: { Footer: "./src/components/SiteFooter.astro" } })`; the theme never overwrites component slots explicitly supplied by the consumer.
- `/search`, `/print/[...slug]`, and `/categories` are injected routes. If the site already owns the same route the build fails instead of overwriting; rename or disable the switch first.

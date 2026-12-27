# Learning-site source map

English | [中文](learning-site-source-map.md)

The F-002 first reading accounts for every one of the pinned `main` tree's 468 file paths: 345 text files read completely and 123 generated, binary, or third-party asset files excluded with individual reasons. The [machine-readable ledger](learning-site-source-ledger.json) records paths, byte sizes, Git blobs, SHA-256, readers, and status. This record supplies source facts and implementation entry points. The F-001 prerequisite, independent acceptance, CI, and PR merge remain separate gates; this record does not close the Issue.

## Pinned baseline and scope

| Item | Pinned value | Verification scope |
| --- | --- | --- |
| Fork | `JerryBlackoo/starlight-theme-folio` | Repository read in this work package |
| `main` commit | `c344c50cd7b2c18b60886414b2be22f6b651b6b6` | Queried again on GitHub on 2026-12-26; still this commit |
| `main` tree | `e7598ce197ad9af899b6157ebf800c34e9783868` | Untruncated recursive tree with 468 blobs |
| Upstream | `excniesNIED/starlight-theme-folio` | Only the pinned `demo` tree and version declarations compared |
| Upstream `demo` commit | `90453c0a893ecd93c6b22a9fd987d5fefbd58875` | 543 blobs; distinct from this repository's `main` |
| Upstream `demo` tree | `d2d39d595b5952e463cecd58502325c0bddf8875` | Shared files compared with the Fork blob by blob |

Sources are the [Fork commit](https://github.com/JerryBlackoo/starlight-theme-folio/commit/c344c50cd7b2c18b60886414b2be22f6b651b6b6) and [upstream demo commit](https://github.com/excniesNIED/starlight-theme-folio/commit/90453c0a893ecd93c6b22a9fd987d5fefbd58875). Every file in the cloud working copy was checked against its Git blob and byte size. Reconstructed local Git history was not used as evidence of a remote commit.

The ledger describes this immutable baseline. It does not automatically count documents added by this work package or later PRs as read. Paths outside the baseline need their own reading and record. Reading and verification took place entirely in an independent cloud environment, without the user's computer or local services.

## Reading ledger

| Status | Count | Scope and meaning |
| --- | --- | --- |
| `READ_FULL` | 345 | Safe text read completely, including implementation, configuration, scripts, workflows, documentation, and license text |
| `EXCLUDED_GENERATED` | 28 | 26 `.i18n.yaml` files, `bun.lock`, and generated `html-viewer-runtime.ts` |
| `EXCLUDED_BINARY` | 3 | Bundled WOFF2 fonts; bytes and licenses checked, without claiming glyph inspection |
| `EXCLUDED_THIRD_PARTY_ASSET` | 92 | Licensed asset data in 90 SVG icons, `file-tree-icons.js`, and `icons-internal.js` |
| `PARTIAL` / `UNREAD` | 0 | No partially read or unknown path inside the pinned tree marked as read |

`READ_FULL` means a first semantic reading, not a defect-free result or a browser test pass. Of the 345 entries, the implementation reader completed 339 and a separate reader completed the 6 files in `lib/mindmap/layout/`. The ledger retains distinct `read_by` values, complete line ranges, and responsibilities for the latter. That contribution is neither independent acceptance of all F-002 work nor approval by a different GitHub account.

Exclusions apply only to generated output, binary data, and licensed vector data. Both `scripts/build-mindmap-html-runtime.mjs` and its authored input `lib/mindmap/export/html-viewer-entry.ts` were fully read; excluding the generated runtime did not exclude its source. Icon adapters, file-tree processors, import/export code, sanitizers, and layout algorithms remained in scope. Asset origins are listed in [third-party licenses](../../THIRD-PARTY-LICENSES.md).

## Assembly and data flow

Paths below are relative to `packages/starlight-theme-folio/`. The [index.ts](../../packages/starlight-theme-folio/index.ts) entry calls the resolver in [options.ts](../../packages/starlight-theme-folio/options.ts), merges components, styles, and UI dictionaries during Starlight configuration, and preserves component overrides explicitly supplied by a site. The Astro integration injects optional routes and build processing; the Vite plugin supplies `virtual:starlight-theme-folio/config` and `virtual:starlight-theme-folio/fonts.css`. These virtual modules are outputs of the existing package assembly, not a reason to create a second configuration source.

| Entry or path | Traced responsibility | Boundary for later changes |
| --- | --- | --- |
| `index.ts`, `options.ts`, `schema.ts`, `types.d.ts` | Option normalization, virtual modules, Astro hooks, route injection, front matter, and types | Establish flags, defaults, locales, and site overrides before changing consumers |
| `components/Head.astro`, `ThemeProvider.astro`, `ThemeSelect.astro` | Initial theme and preference bootstrap, theme mode, SEO, and explicit language preference | Initial load and Astro navigation must honor the same attributes and storage contract |
| `components/Header.astro`, `ReaderPrefs.astro`, `lib/reader-prefs.ts` | Header menus, page tools, reading width/columns, fonts, size, spacing, and answer defaults | Reuse selectors, sliders, and state application; menu appearance does not prove persistence |
| `lib/popover-manager.ts`, `select-dropdown.ts`, `sliding-indicator.ts` | Exclusive popovers, keyboard dismissal, positioning/size transitions, and custom list selection | Preserve the no-native-`select` and reduced-motion contracts |
| `components/PageFrame.astro`, `Sidebar.astro`, `SidebarSublist.astro`, `MobileMenuToggle.astro`, `lib/mobile-nav.ts` | Page shell, category sidebar, mobile navigation, and focus/scroll lifecycle | Verify desktop and mobile operations separately and avoid listeners surviving navigation |
| `components/MarkdownContent.astro`, `PageTitle.astro`, `lib/needs-katex.ts`, `question-fold.ts` | Prose mounting, article tools, conditional math resources, and question-section folding | Existing contracts govern prose, answers, copying, and export policy |
| `components/BlockToc.astro`, `MobileTableOfContents.astro`, `lib/toc.ts` | Heading hierarchy, active ranges, compact entries, and scroll synchronization | Long introductions, skipped heading levels, revealed containers, and scrolling to the top need live-page checks |
| `styles/`, `lib/fonts.ts`, `font-loader.ts`, `code-themes.ts` | Paper/ink tokens, font isolation/loading, code themes, and responsive layout | Reuse existing tokens and verify declared color values separately from rendered appearance |
| `markdown/`, `lib/kit/`, `components/kit/` | Remark/Rehype extensions, 30 public Kit components, containers, and interaction runtimes | Preserve `.not-content`, `.folio-prose-slot`, and `folio:container-reveal` |
| `lib/answers.ts`, `answers-detect.ts`, `answers-appendix.ts`, `lib/print-shell.ts`, `print/index.ts` | Answer modes, extraction/grouping, print shell, image/table preferences | Cover question/answer boundaries with original exercises; reading does not prove printing correctness |
| `lib/categories.ts`, `tags.ts`, `locale.ts`, `related.ts`, `url-prediction.ts` | Category paths, tags, locale ownership, related posts, and old-path prediction | Keep locale filtering consistent with aggregate pages and search |
| `routes/search.astro`, category/archive/tag routes, `components/PostRows.astro` | Standalone Pagefind search, aggregate lists, category filters, and row presentation | Keep aggregate pages out of Pagefind prose; exercise request tokens and empty states |
| `build/content-index.ts`, `build/mdx-degrade.ts`, `lib/ai-prompts.ts` | Content indexing, lexical MDX degradation, body restriction, and AI/MCP prompts | Distinguish the indexer's string front matter from runtime boolean flags |
| `build/llms.ts`, `mcp-index.ts`, `routes/raw-md.ts`, `rss.xml.ts`, `robots.txt.ts` | LLM/MCP corpora, raw Markdown, RSS, and robot rules | Generate according to flags, content restrictions, and site configuration; do not assume every body is public |
| `build/prose-patch.ts`, `data-store.ts`, `optimize-svg.ts`, `og.ts` | Prose selector patches, externalized data, SVG processing, and OG generation | Build outputs and prose semantics still require separate verification |
| `components/Footer.astro`, `FullscreenShell.astro`, `lib/umami-stats.ts` | Shared tracking scheduling, virtual pageviews, public counter read workflow on page entry, footer, and standalone shell | Distinguish tracking opt-out from public counter reads |
| `lib/watermark.ts` | Shared watermark resolution/rendering for print, mindmap preview, and exports | Preview and every export format consume one configuration source |

The prose export chain indexes content through `content-index.ts`, then degrades supported JSX and collapsible content through `mdx-degrade.ts` for the LLM/MCP builders. `raw-md.ts` reuses that engine while retaining front matter according to its own output contract. `isAiPromptGuarded` and `isBodyRestricted` are different predicates and cannot be interchanged. The machine ledger is authoritative for each full path's reading status.

## Mindmap source chain

Mindmap behavior spans more than one rendering component. The following modules were included in the first reading, but this does not establish passing import, editing, export, or mobile interaction tests.

| Path prefix `lib/mindmap/` | Responsibility |
| --- | --- |
| `types.ts`, `operations.ts`, `storage.ts`, `idb-images.ts`, `sanitize.ts` | Document structures, immutable editing operations, drafts/images, and sanitization boundaries |
| `mount.ts`, `editor.ts`, `panels.ts`, `outliner.ts` | Reader-page mounting, workbench lifecycle, panels, and outline editing |
| `drag.ts`, `pan-zoom.ts`, `shortcuts.ts`, `search.ts` | Pointer/touch dragging, zoom/pan, shortcuts, and find/replace |
| `measure.ts`, `renderer.ts`, `themes.ts`, `code-tokens.ts` | Node measurement, SVG rendering, themes, and code tokens |
| `layout/index.ts`, `layout/shared.ts` | Visible measured tree, structure dispatch, floating nodes, boundaries/summaries/relations, and global bounds |
| `layout/tree.ts`, `timeline.ts`, `fishbone.ts`, `radial.ts` | Tree, timeline, fishbone, and radial geometry; timelines follow input order without parsing or sorting dates |
| `import/parsers.ts`, `markdown.ts`, `xml-adapter.ts` | Format detection/import, Markdown, and XML adaptation |
| `export/formats.ts`, `image.ts`, `fonts-embed.ts`, `pdf-writer.ts` | Document formats, image/vector/PDF output, external images, and embedded fonts |
| `export/html.ts`, `html-viewer-entry.ts` | Offline HTML generation and its authored interaction entry; generated bundle excluded separately |

The layout chain passes `MindMapDocument` and theme values into `computeLayout`, builds a visible measured tree, dispatches to structure algorithms, then adds document-ordered boundaries/summaries, relations, and global bounds. Radial nudging and relation placement are bounded heuristics; source reading cannot prove overlap-free output for every dense input. Ordinary nodes' `forceExpandAll` and nested maps' expansion/depth conditions also require separate checks against caller contracts. These are verification boundaries, not confirmed product defects.

## Upstream and version differences

The two pinned trees share 468 paths: 464 blobs are identical and 4 differ: `bun.lock`, root `package.json`, `scripts/i18n-check.mjs`, and `tsconfig.json`. The upstream demo tree adds 75 files and removes none of the Fork baseline files. **Every blob in `packages/` is identical**. Obtaining the demo application does not require a second copy of theme source.

Added files include Astro configuration, demo roadmap documentation, static assets, `src/components/`, category configuration, a content loader, bilingual examples, mindmap data, and a 404 page. The machine ledger records all differing paths. These additions, checked only at tree/version level, are not marked as semantically read file by file.

| Declaration | Pinned baseline value |
| --- | --- |
| Theme version and license | `0.1.0`, `MIT` |
| Node / Bun | `>=22.23.4` / `1.4.4` |
| Root development Astro / Starlight | `^7.4.12` / `^0.43.1` |
| Theme peer Astro / Starlight | `>=7.0.0 <8` / `>=0.43.0 <1` |
| Pagefind override / TypeScript | `1.6.0` / `^6.0.3` |

These are declarations in pinned `package.json` files. Version ranges are not asserted to be installed versions, and the upstream demo branch is not a build acceptance result for this repository.

## Corrected documentation assumptions

| Earlier statement or assumption | Source fact and correction | Source |
| --- | --- | --- |
| 61 icons and 20 or 22 Kit components | There are 90 SVG assets and 30 public Kit exports | `assets/icons/index.ts`, `components/kit/index.ts` |
| Default fonts are `song` / `serif`; custom example defaults are not registered | Built-in defaults are `hei` / `mono`; non-empty custom lists replace each group, and the example now selects registered `zhi-song` / `mono` | `lib/fonts.ts` |
| Font defaults never depend on list order | An unavailable custom default ID falls back to the built-in default ID, then the first list entry | `resolveFontsConfig` |
| `umami.disabled` also blocks public counter requests | It suppresses tracking scripts and virtual pageviews; this preference does not disable public counter reads. With complete configuration and no cache hit, page entry triggers one read workflow without polling, which can involve multiple HTTP requests | `lib/umami-stats.ts` |
| A complete copyright string updates its year automatically | The full string is literal; only the year element generated by the `brand` path updates automatically | `components/Footer.astro` |
| A remembered language redirects every mismatched prefix | Redirection applies only at the site root entry for a saved valid non-empty locale, preserving query and fragment | `components/Head.astro` |
| Body restriction requires both explicit `copyable: false` and `printable: false` | The predicate is `copyable === false` and `printable !== true`, including omitted `printable` | `lib/ai-prompts.ts`, `build/content-index.ts` |

Corrections update the [options reference](../reference/options.en.md), [token reference](../reference/tokens.en.md), [configuration guide](../user/configuration.en.md), [repository map](repo-map.en.md), and [terminology](../i18n/terminology.en.md). This work package does not change runtime behavior. Source observations needing browser reproduction remain separate; static observations are not reported as fixes.

## Verification and rollback

Ledger verification must compare the pinned GitHub tree's path set, blob SHAs, and byte sizes, then recompute Git blobs and SHA-256 from actual files. A count mismatch, unknown path, or missing exclusion reason cannot pass T-002. Generate bilingual records according to `docs/AGENTS.md` and run documentation, format, and lint gates. Existing CI also checks Astro types, icons, and `npm pack --dry-run`; it builds a site only when `astro.config.mjs` exists. A conditional skip on `main` is not browser acceptance.

This work package changes documentation and the ledger only, without an independently operable UI change, so it adds no screenshots purporting to prove a feature. Existing synthetic-site browser evidence applies only to its own commit and test scope. Later features still follow the F-001, F-003, and F-041 through F-044 dependencies, retaining reference/before/after screenshots, operation assertions, and independent visual review. Actual CI runs, fixed PR head, and review results belong in the PR. F-002 remains unaccepted while F-001 is incomplete.

Rollback reverts this work package's documentation commit, restoring both language files, generated records, index entry, and ledger together. There is no runtime migration or site-data rollback. A later baseline requires an additional reading scope rather than overwriting the historical facts of this pinned commit.

# Design tokens

> Built on a paper-and-ink visual baseline, every colour, radius, easing curve, and control height is exposed as a CSS variable under the `--folio-` prefix. Override variables rather than selectors.

English | [中文](tokens.md)

## Colour

| Variable | Purpose | `gray` | `green` | `cream` | `dark` |
| --- | --- | --- | --- | --- | --- |
| `--folio-canvas` | Page background | `#f4f5f6` | `#eef5eb` | `#f7f4ed` | `#161512` |
| `--folio-surface` | Cards, panels, code background | `#e7ebee` | `#e6ede3` | `#eeece7` | `#26241f` |
| `--folio-fg` | Primary text | `#191c1f` | `#1b1f19` | `#1e1d1a` | `#eeece6` |
| `--folio-muted` | Secondary text | `#535c65` | `#586553` | `#635f54` | `#bab5a8` |
| `--folio-border` | Borders and dividers | `#d1d6db` | `#d1dace` | `#dcd9d0` | `#3a372f` |
| `--folio-accent` | Links, current item, emphasis | `hsl(226, 35%, 48%)` | `hsl(226, 35%, 48%)` | `hsl(226, 35%, 48%)` | `hsl(226, 54%, 69%)` |
| `--folio-accent-fg` | Text on the accent colour | `#fbfcfd` | `#f7fbf5` | `#fbf9f4` | `#161512` |

The four accent schemes switch through `html[data-theme]` and map onto `--sl-color-*`; all three light schemes share `html[data-mode="light"]` to keep scrollbars, nav surfaces, and inline code backgrounds consistently light. Dark mode also defines 8 translucent highlighter tokens (`--folio-hl-{yellow,orange,blue,cyan,green,purple,red,accent}`) and high-contrast `::selection` (paired with pastel highlight tints in light mode).

## Radius, easing, and sizing

| Variable | Default | Purpose |
| --- | --- | --- |
| `--folio-radius-xs` | `4px` | Inline code, kbd |
| `--folio-radius-sm` | `6px` | Buttons, inputs, menu items |
| `--folio-radius-md` | `8px` | Cards, dropdown panels, tables |
| `--folio-radius-lg` | `12px` | Large cards, answer blocks |
| `--folio-radius-xl` | `16px` | Popover panels and large frames |
| `--folio-radius-full` | `9999px` | Pill badges and circular send buttons |
| `--folio-radius-control` | `8px` | Shared header control radius (ReaderPrefs, ThemeSelect, LanguageSelect, Search, Drawer) |
| `--folio-radius-menu` | `8px` | Dropdown menu surface radius |
| `--folio-radius-menu-item` | `6px` | Nested dropdown item radius paired with 8px menus |
| `--folio-ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Open and glider transitions |
| `--folio-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Symmetric toggle transitions |
| `--folio-ctrl-h` | `2.25rem` (`1.875rem` on mobile) | Shared header control height |
| `--folio-doc-font-size` | `12pt` | Body font-size step |
| `--folio-doc-line-height` | `2.05` | Default prose line height |
| `--folio-doc-block-gap` | `1.3em` | Paragraph gap step (preset index `5`) |

## Illustration

| Variable | Default | Purpose |
| --- | --- | --- |
| `--art-field` | card accent family | Full-bleed colour field, darkened 8–12 lightness points in dark mode |
| `--art-carrier` | `#faf9f5` | Ivory carrier shape (55–80% of canvas area) |
| `--art-ink` | `#141413` | Near-black strokes and solid dots |

Illustrations follow a three-layer geometric convention: a full-bleed `--art-field` backdrop, an ivory `--art-carrier` shape, and near-black `--art-ink` linework built strictly from `path`, `rect`, and `circle` primitives across three stroke weights, with all fills/strokes bound to `var(--art-*)` so dark mode adapts automatically.

## Fonts

| Variable | Purpose |
| --- | --- |
| `--folio-font-cjk` | Active Chinese stack |
| `--folio-font-latin` | Active Western stack (strict Latin `unicode-range` isolation, no generic family keyword) |
| `--folio-font-mono` | Monospace stack, fixed for code and kbd |
| `--sl-font` | Combined result: `var(--folio-font-latin), var(--folio-font-cjk), generic fallback` |
| `--folio-print-font-body` | Print shell body typography role (derived from active font preferences) |
| `--folio-print-font-heading` | Print shell heading typography role |
| `--folio-print-font-ui` | Print shell toolbar, controls, and metadata UI font role |
| `--folio-print-font-mono` | Print shell code block and `<kbd>` monospace role |

## State attributes

| Attribute | Values | Effect |
| --- | --- | --- |
| `html[data-theme]` | `gray` / `green` / `cream` / `dark` | Selects the palette |
| `html[data-mode]` | `light` / `dark` | Derived semantics; components must not hardcode |
| `html[data-folio-layout]` | `all` / `no-toc` / `no-nav` / `clean` | Column layout |
| `html[data-folio-header]` | `hide-title` / `hide-cover` / `hide-both` | Title and cover banner visibility |
| `html[data-folio-width]` | `wide` / `full` | Content width |
| `html[data-folio-columns]` | `left right` / `left` / `right` / empty | Currently visible side columns |
| `html[data-folio-ghost]` | `left right` / `left` / `right` / empty | Hidden columns reserving grid space |
| `html[data-folio-drawer]` | `yes` | Enables native desktop popover drawer when sidebar is hidden |
| `html[data-folio-mobile-nav]` | `open` | Mobile (`<50rem`) drawer open state (bypasses iOS Safari Popover quirks) |
| `html[data-folio-table]` | `wrap` / `full` / `scroll` | Prose 3-state table display mode (default `wrap`) |
| `html[data-folio-font-cjk]` | `hei` / `song` / `wen-kai` / `zhi-song` / `xi-hei` / `maple-cn` | Chinese font (default `hei`) |
| `html[data-folio-font-latin]` | `mono` / `sans` / `serif` | Western font (default `mono`) |
| `html.answers-hidden` | boolean class | Hides answer bodies |
| `html.folio-sidebar-collapsed` | boolean class | Desktop sidebar collapsed state |

## Storage keys

| Key | Values | Purpose |
| --- | --- | --- |
| `folio-theme` | same as `data-theme`, plus `system` | Theme choice |
| `folio-reader-layout` | `all` / `no-toc` / `no-nav` / `clean` | Column layout |
| `folio-reader-header` | `show-all` / `hide-title` / `hide-cover` / `hide-both` | Header area visibility |
| `folio-reader-width` | `default` / `wide` / `full` | Content width |
| `folio-reader-font` | `0`–`9` | Font-size preset index |
| `folio-reader-gap` | `0`–`9` | Paragraph gap preset index (default `5` = `1.3em`) |
| `folio-table-mode` | `wrap` / `full` / `scroll` | Table display mode (fit & wrap / stretch / horizontal scroll) |
| `folio-font-cjk` | font id | Chinese font choice |
| `folio-font-latin` | font id | Western font choice |
| `folio-answers-default` | `expanded` / `collapsed` / `end` / `hidden` | Default answer state |
| `folio-print-auto-mcq` | `0` / `1` | Automatic objective-question table grouping |
| `folio-print-table-pairs` | `1`–`5` | Side-by-side table column pairs |
| `folio-print-img-size` | `compact` / `auto` / `full` | 3-tier print image sizing preference |
| `folio-sidebar-collapsed` | `0` / `1` | Sidebar collapsed preference |
| `folio-toc-folded` | `0` / `1` | Right-column TOC folded preference |
| `folio-search-back` | URL (`sessionStorage`) | Header search returns to the last result |
| `folio-lang` | locale code (e.g. `en` / `zh`) | Language preference (written only on explicit choice) |
| `umami.disabled` | `"1"` | Opts out of Umami tracking scripts and virtual pageviews; this preference does not disable public counter reads. With complete configuration and no cache hit, page entry triggers one read workflow without polling |

Key names are a public contract once released; renaming requires a migration note.

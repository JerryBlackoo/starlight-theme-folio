# 选项参考

> 完整的 `starlight-theme-folio` 插件配置说明，包含最小可用配置、全量配置与各子系统可直接粘贴的 `astro.config.mjs` 片段。

[English](options.en.md) | 中文

## 顶层选项

| 选项 | 类型 | 默认值 | 说明与示例 |
| --- | --- | --- | --- |
| `accents` | `Array<'gray' \| 'green' \| 'cream' \| 'dark'>` | 四档全开 | 控制 ThemeSelect 可见纸墨方案；[查看示例](#外观与阅读设置) |
| `prefs` | `boolean` | `true` | 阅读设置面板（宽度、栏位、顶部区域、字体、字号、间距）；[查看示例](#外观与阅读设置) |
| `answers` | `boolean` | `false` | 折叠答案样式、顶栏三态开关与文末汇总分表；[查看示例](#折叠答案与打印) |
| `print` | `boolean` | `false` | 注入独立白纸打印壳 `/print/[...slug]`；[查看示例](#折叠答案与打印) |
| `watermark` | `false \| FolioWatermarkOptions` | `false` | 统一可配置水印（标题、描述、颜色、字体、透明度、角度、平铺与分目标开关），覆盖打印、思维导图预览与全格式导出；[查看示例](#水印与思维导图) |
| `encrypted` | `boolean` | `false` | 启用 `EncryptedContent` 客户端 AES-256-GCM 解锁运行时；[查看示例](#全量配置) |
| `search` | `'page' \| 'native'` | `'page'` | 独立多级分类筛选搜索页 `/search` 或 Starlight 原生搜索；[查看示例](#搜索) |
| `categories` | `false \| FolioCategoriesOptions` | `false` | 多级分类页、侧栏分组与构建期未分类门禁；[查看示例](#分类) |
| `archives` | `boolean \| FolioArchivesOptions` | `false` | 按需注入按年月分组的 `/archives` 归档页；[查看示例](#分类) |
| `tags` | `boolean \| FolioTagsOptions` | `false` | 按需注入 `/tags` 标签云与 `/tags/[tag]` 详情页；[查看示例](#分类) |
| `mindmap` | `boolean \| FolioMindmapOptions` | `false` | 按需注入基于 `FullscreenShell` 的 `/mindmap` 纯 SVG 思维导图全屏工作台；[查看示例](#水印与思维导图) |
| `fonts` | `FontsUserConfig` | 黑体 + 西文等宽 | 独立中/西文字体注册（按需切片 CDN 或本地 woff2）；[查看示例](#字体) |
| `nav` | `FolioNavItem[]` | `[]` | 顶栏主导航（支持多语言 `translations`）；[查看示例](#导航与页脚) |
| `footer` | `FolioFooterOptions` | 见下 | 2×2 页脚（导航、版权、社交、入页单次 Umami 计数与相关推荐）；[查看示例](#导航与页脚) |
| `langPref` | `boolean` | `false` | 仅按用户显式语言选择持久化重定向；[查看示例](#语言偏好) |
| `markdown` | `FolioMarkdownOptions` | 全开 | Markdown 扩展插件开关；[查看示例](#markdown-扩展) |
| `build` | `FolioBuildOptions` | 见下 | OG 分享图、data-store 外置与 SVGO 优化；[查看示例](#构建增强) |
| `perf` | `FolioPerfOptions` | 见下 | 超大文档性能优化开关；[查看示例](#超大文档性能) |
| `seo` | `FolioSeoOptions` | 基础项默认开 | Head SEO、JSON-LD、`/robots.txt` 与 `/rss.xml`；[查看示例](#seo) |
| `geo` | `FolioGeoOptions` | 按需开启 | `/raw/*.md`、问问 AI 分裂按钮、`llms.txt` 与 MCP 语料；[查看示例](#geo) |

## 最小可用配置

只需两步即可启动主题：在 `astro.config.mjs` 的 `starlight({ plugins })` 接入 `folio()`，并在 `src/content.config.ts` 用 `folioSchema` 扩展 `docsSchema`。

`astro.config.mjs`：

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  site: "https://docs.example.com",
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [folio()],
    }),
  ],
});
```

`src/content.config.ts`（`schema` 扩展，见 [Front matter 扩展](#front-matter-扩展)）：

```ts
import { defineCollection } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { folioSchema } from "starlight-theme-folio/schema";

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: folioSchema }),
  }),
};
```

[返回顶层选项表](#顶层选项)

## 全量配置

生产文档站可按需组合所有核心能力：

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { unified } from "@astrojs/markdown-remark";
import folio from "starlight-theme-folio";

export default defineConfig({
  site: "https://docs.example.com",
  scopedStyleStrategy: "where",
  markdown: {
    processor: unified({}),
  },
  integrations: [
    starlight({
      title: "My Docs",
      defaultLocale: "root",
      locales: {
        root: { label: "English", lang: "en" },
        zh: { label: "简体中文", lang: "zh-CN" },
      },
      plugins: [
        folio({
          accents: ["gray", "green", "cream", "dark"],
          prefs: true,
          answers: true,
          print: true,
          watermark: {
            title: "My Docs",
            description: "https://docs.example.com",
          },
          encrypted: true,
          search: "page",
          archives: true,
          tags: true,
          mindmap: true,
          langPref: true,
          nav: [
            { href: "/docs/", label: "Docs", translations: { "zh-CN": "文档" } },
            { href: "/categories/", label: "Categories", translations: { "zh-CN": "分类" } },
          ],
          categories: {
            basePath: "/categories",
            onUncategorized: "error",
            tree: [
              {
                name: "Guides",
                translations: { "zh-CN": "指南" },
                path: "guides",
              },
            ],
          },
          footer: {
            copyright: "Copyright © 2026 My Docs. All rights reserved.",
            links: [
              { href: "/", label: "Home", translations: { "zh-CN": "首页" }, icon: "home" },
              {
                href: "/categories/",
                label: "Categories",
                translations: { "zh-CN": "分类" },
                icon: "categories",
              },
            ],
            socials: [
              { href: "https://github.com/example/docs", label: "GitHub", icon: "github" },
              { href: "mailto:hello@example.com", label: "Email", icon: "mail", external: false },
            ],
            relatedPosts: { limit: 6 },
            rss: true,
            sitemap: true,
            analytics: {
              websiteId: "00000000-0000-0000-0000-000000000000",
              shareUrl: "https://analytics.example.com/share/your-share-slug",
              scripts: ["https://analytics.example.com/script.js"],
            },
          },
          seo: {
            dedupTitle: true,
            ogMeta: true,
            jsonLd: { organizationName: "My Docs" },
            robots: true,
            rss: true,
          },
          geo: {
            rawMarkdown: true,
            llms: { siteName: "My Docs" },
            mcp: { docHref: "/use-mcp" },
          },
        }),
      ],
    }),
  ],
});
```

[返回顶层选项表](#顶层选项)

## 外观与阅读设置

- `accents` 控制 `ThemeSelect` 可见的纸墨配色条目（`system` 恒在首位）；菜单内同时提供 12 套零 JS Shiki 代码高亮主题（默认与 `palette.css` 对齐的 `folio` 主题，另含 11 套精选 Shiki 预设）且与阅读设置同步，全站弹层均采用平滑位姿过渡。具体色彩令牌见 [`tokens.md`](tokens.md)。
- `prefs` 开启后在顶栏挂载阅读设置面板，提供正文宽度、可见栏位、顶部区域、三态表格显示、中/西文字体、代码高亮主题、字号与段距档位，跨页持久化于 `localStorage`。

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          accents: ["gray", "cream", "dark"],
          prefs: true,
        }),
      ],
    }),
  ],
});
```

[返回顶层选项表](#顶层选项)

## 折叠答案与打印

- `answers: true` 启用 `<details data-answer>` 统一样式、顶栏三态按钮（折叠 / 展开 / 隐藏）与阅读设置四态默认（含文末汇总分表）。
- `print: true` 注入独立 `/print/[...slug]` 白纸打印路由。仅当文章实际包含折叠答案时，打印设置面板才显示「打印答案模式」分区；屏幕预览跟随所选主题与字体，PDF 导出恒为白底黑字。
- 站点若已自行声明 `/print` 路由，启动或构建阶段会直接报错提示冲突。

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "Course Notes",
      plugins: [
        folio({
          answers: true,
          print: true,
        }),
      ],
    }),
  ],
});
```

在需要开放打印按钮的文章 front matter 中添加 `printable: true`（需先扩展 `folioSchema`）。

[返回顶层选项表](#顶层选项)

## 水印与思维导图

- `watermark` 通过统一渲染内核驱动 `/print/` 预览与 PDF、思维导图实时视口、导出 SVG、PNG / 透明 PNG / JPG / PDF 及离线交互 HTML（含 HTML 内导出 SVG）。可配置 `title`、`description`、`layout`（`'auto' | 'center' | 'tile'`）、`angle`（默认 `-28`）、`color` / `darkColor`、`opacity` / `darkOpacity`、`titleFont` / `descriptionFont`、`titleSize` / `descriptionSize`、`gapX` / `gapY` 与 `targets`（按目标分别开关）；单页 front matter 可用 `watermark: false` 跳过。
- `mindmap: true`（或 `{ basePath: '/mindmap' }`）注入基于 `FullscreenShell` 的独立全屏工作台路由，与 Markdown ```` ```mindmap ```` 围栏和 `<MindMap />` 组件共享 14 种布局与全格式导出引擎。

```js
folio({
  mindmap: true,
  watermark: {
    title: "Starlight Folio",
    description: "https://folio.hxcn.dev",
    layout: "auto",
    angle: -28,
    opacity: 0.07,
    darkOpacity: 0.08,
  },
});
```

[返回顶层选项表](#顶层选项)

## 搜索

- `search: "page"`（默认）注入独立 `/search` 页面（Pagefind 1.6），按语言隔离检索实例，支持多级分类树 OR 多选筛选与章节 `sub_results` 命中高亮。
- `search: "native"` 回退至 Starlight 内置搜索弹窗。

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          search: "page",
        }),
      ],
    }),
  ],
});
```

[返回顶层选项表](#顶层选项)

## 分类

`categories` 驱动 `/categories` 总览与分支页、面包屑与搜索分类树。解析时会先剥离语言前缀（如 `zh/`），再按最长路径前缀匹配节点，确保中英文索引键稳定一致、展示名按当前语言渲染。

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `tree` | `FolioCategoryNode[]` | 必填 | 多级分类树，每项含 `path`、`name`、可选 `translations` 与 `children` |
| `basePath` | `string` | `'/categories'` | 注入分类路由前缀 |
| `contentPrefix` | `string` | `''` | 文档 ID 剥离前缀（如 `'posts'`） |
| `skipTopLevel` | `string[]` | `[]` | 跳过分类校验的顶级目录 |
| `onUncategorized` | `'off' \| 'warn' \| 'error'` | `'warn'` | 构建期遇到未命中分类树的文档时告警或报错 |

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          categories: {
            basePath: "/categories",
            onUncategorized: "error",
            tree: [
              {
                name: "Documentation",
                translations: { "zh-CN": "文档" },
                path: "docs",
                children: [
                  { name: "Guides", translations: { "zh-CN": "指南" }, path: "user" },
                  { name: "Reference", translations: { "zh-CN": "参考" }, path: "reference" },
                ],
              },
              {
                name: "Examples",
                translations: { "zh-CN": "示例" },
                path: "examples",
              },
            ],
          },
        }),
      ],
    }),
  ],
});
```

[返回顶层选项表](#顶层选项)

## 字体

中文与西文通过严格 `unicode-range` 码位隔离实现完全独立切换：切换西文不会改变汉字与中文标点，切换中文也不会影响拉丁字符。内置默认值为 `{ cjk: "hei", latin: "mono" }`，首屏零外部字体请求。非空自定义数组会替换对应组的内置列表；先采用该列表中存在的 `default` ID，否则依次回退到该组内置默认 ID、列表第一项。中文 WebFont（`wen-kai`、`zhi-song`、`xi-hei`、`maple-cn`）采用按需加载的 `cn-font-split` 切片样式表（`font-display: swap`），仅在用户选中时拉取并在加载失败时落回各自的回退栈与输出控制台告警。

| 组 | `id` | 默认来源（按面板顺序） |
| --- | --- | --- |
| 中文 | `hei` | 系统黑体（`PingFang SC` / `Microsoft YaHei` / `Noto Sans CJK SC`），默认项、零请求 |
| 中文 | `song` | 系统宋体（`Songti SC` / `SimSun` / `Noto Serif CJK SC`），零请求 |
| 中文 | `wen-kai` | 霞鹜文楷按需切片 CDN + 楷体回退 |
| 中文 | `zhi-song` | 霞鹜新致宋按需切片 CDN + 宋体回退 |
| 中文 | `xi-hei` | 霞鹜新晰黑按需切片 CDN + 黑体回退 |
| 中文 | `maple-cn` | Maple CN 按需切片 CDN + 等宽黑体回退 |
| 西文 | `mono` | `Folio Maple Mono`（内置 woff2，严格拉丁 `unicode-range`），默认项 |
| 西文 | `sans` | `Folio Latin Sans`（严格拉丁 `unicode-range`） |
| 西文 | `serif` | `Folio Latin Serif`（严格拉丁 `unicode-range`） |

支持本地 `woff2` 或远程切片 `stylesheet` 自定义注册：

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          fonts: {
            default: { cjk: "hei", latin: "mono" },
            cjk: [
              { id: "hei", label: "黑体", stack: "'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif" },
              {
                id: "xi-hei",
                label: "霞鹜新晰黑",
                family: "LXGW Neo XiHei",
                stylesheet: "https://fontsapi.zeoseven.com/19/main/result.css",
                stack: "'LXGW Neo XiHei', 'PingFang SC', 'Microsoft YaHei', sans-serif",
              },
            ],
          },
        }),
      ],
    }),
  ],
});
```

- 自定义 WebFont `family` 必须提供合法 `.woff2` 路径或 `stylesheet` URL，否则启动期立即报错拦截。
- 代码块与 `<kbd>` 固定使用 `--folio-font-mono`，不跟随西文正文选项变化。

[返回顶层选项表](#顶层选项)

## 导航与页脚

- `nav` 为空时顶栏仅显示站点标题与工具控件；非空时按数组顺序渲染并自动本地化 `href` 与 `translations`。
- `footer` 在桌面端采用 2×2 网格（左列上方导航 / 下方版权，右列上方社交图标 / 下方访问量），移动端自动堆叠，打印时整体隐藏。
- `footer.analytics` 将 Umami 统计接入沉淀为主题原生能力：追踪脚本经 `scheduleFolioAnalytics` 在 `Footer.astro` 与 `FullscreenShell.astro` 共用空闲单次注入（尊重 `localStorage["umami.disabled"] === "1"`），交互工作台可通过 `trackFolioPageview` 上报带 Query 的虚拟页面浏览（自动去重并在 `script.js` 就绪后冲洗）；`/api/share/:slug` 访问量查询在**进入页面时单次拉取**（`cacheTtlMs` 默认 `0`，不设任何后台定时轮询以保障性能），页脚默认展示「浏览量」（`Views`）与「在线」（`Online`，最近一小时访客数）。

| `footer` 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `copyright` | `string` | — | 按原样显示的完整版权文案；其中的年份由调用方维护 |
| `brand` | `{ label: string; href?: string }` | — | 未填 `copyright` 时渲染版权图标 + 动态年份 + 品牌 |
| `poweredBy` | `boolean \| { label: string; href?: string }` | `false` | 可选在版权区后追加 “Powered by …” 归属链接 |
| `links` | `FolioFooterLink[]` | `[]` | 左上导航链接，可选 `icon` 与 `translations` |
| `socials` | `FolioFooterLink[]` | `[]` | 右上社交图标（支持 `github`、`x`、`qq`、`bilibili`、`mail`、`copyright` 等 90 枚内置图标） |
| `relatedPosts` | `boolean \| { limit?: number; pathAliases?: Record<string, string> }` | `{ limit: 6, pathAliases: {} }` | 文末混合打分双列相关推荐（默认最多 6 篇）与 404 旧路径别名映射 |
| `rss` / `sitemap` | `boolean` | `false` | 在导航末尾追加 RSS / 网站地图链接 |
| `analytics` | `false \| FolioFooterAnalyticsOptions` | `false` | Umami 脚本注入与入页单次统计展示（`shareUrl`、`websiteId`、`scripts`、`showViews`、`showOnline`、`cacheTtlMs`） |

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  site: "https://docs.example.com",
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          footer: {
            copyright: "Copyright © 2026 My Docs. All rights reserved.",
            links: [
              { href: "/", label: "Home", translations: { "zh-CN": "首页" }, icon: "home" },
              {
                href: "/categories/",
                label: "Categories",
                translations: { "zh-CN": "分类" },
                icon: "categories",
              },
            ],
            socials: [
              { href: "https://github.com/example/docs", label: "GitHub", icon: "github" },
              { href: "mailto:hello@example.com", label: "Email", icon: "mail", external: false },
            ],
            relatedPosts: { limit: 6 },
            rss: true,
            sitemap: true,
            analytics: {
              websiteId: "00000000-0000-0000-0000-000000000000",
              shareUrl: "https://analytics.example.com/share/your-share-slug",
              scripts: ["https://analytics.example.com/script.js"],
              showViews: true,
              showOnline: true,
              cacheTtlMs: 0,
            },
          },
        }),
      ],
    }),
  ],
});
```

[返回顶层选项表](#顶层选项)

## 语言偏好

`langPref: true` 时，仅当用户通过语言选择器显式选择过受支持的非空 locale 前缀（写入 `localStorage["folio-lang"]`），并访问站点根入口（含 `base` 根路径与根 `index.html`）时跳转到该语言首页，保留 Query 与 Hash。文章深层链接和已有语言前缀不触发此重定向；首次访问绝不依据 IP 或 `Accept-Language` 自动跳转。

[返回顶层选项表](#顶层选项)

## Markdown 扩展

| 键 | 默认值 | 作用 |
| --- | --- | --- |
| `includes` | `true` | `<!-- @include: file{10-25} -->` 与 `#region` 片段导入 |
| `marker` | `true` | `==高亮=={.variant}` 八色荧光笔与语义别名（`info` / `tip` / `note` 紫 / `caution` / `warn` / `danger`，裸写法默认 `orange`） |
| `abbreviations` | `true` | `*[SSR]: 服务端渲染` 自动生成支持触屏 / 键盘 / 悬停浮层的 `<abbr>` |
| `imageZoom` | `true` | 正文图片点击与键盘灯箱放大（自动跳过装饰小图标） |
| `figureMath` | `true` | `<figcaption>` 与 `<svg><text>` 内联公式 |
| `mermaid` | `true` | Mermaid 代码块转换与客户端缩放渲染 |
| `mindmap` | `true` | 纯 HAST ```` ```mindmap ```` 围栏转换（`.md` / `.mdx` 通用，数据按需异步拉取，不污染 `public/`） |
| `tableLayout` | `true` | 智能表格包装（`.folio-table-wrap`）、紧凑/定宽分档与 `<wbr>` 软断点注入，配合阅读设置三态表格显示 |
| `richTable` | `true` | 纯 HAST ```` ```table ```` 多列块级表格 DSL，单元格内可直接写代码块、公式、列表与合并行列 |

此外，主题默认启用两项结构性增强：连续两个及以上 `layout="half"` 卡片自动编组为 CSS Grid（`rehypeCardGrid`），以及 `<!-- folio-code-tabs -->` 注释包裹的纯 Markdown 多标签代码块（`remarkCodeTabs`）。

[返回顶层选项表](#顶层选项)

## 构建增强

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `og` | `false \| FolioOgOptions` | `false` | 构建后并行渲染分享图；`scale` 默认 `0.75` |
| `dataStore` | `'auto' \| 'externalize' \| 'off'` | `'auto'` | 超大 data-store 外置策略 |
| `optimizeSvg` | `boolean` | `false` | 构建后对正文内联 SVG 运行 SVGO |

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import folio from "starlight-theme-folio";

export default defineConfig({
  scopedStyleStrategy: "where",
  integrations: [
    starlight({
      title: "My Docs",
      plugins: [
        folio({
          build: {
            og: { outDir: "dist/og", scale: 0.75, concurrency: 4, fonts: [] },
            dataStore: "auto",
            optimizeSvg: false,
          },
        }),
      ],
    }),
  ],
});
```

`og` 需要可选对等依赖 `satori`、`sharp`、`@resvg/resvg-js`；`optimizeSvg` 需要 `svgo`。未安装时输出可读告警并跳过，不阻断其余构建。

[返回顶层选项表](#顶层选项)

## 超大文档性能

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prosePatch` | `'off' \| 'warn' \| 'apply'` | `'warn'` | 替换 Starlight 三条高开销正文选择器；仅 `'apply'` 改写 CSS |
| `contentVisibility` | `boolean` | `true` | 屏外块启用 `content-visibility`，仅屏幕生效 |
| `headingLinks` | `boolean` | `false` | 标题锚点 SVG |
| `katexOutput` | `'mathml' \| 'html' \| 'htmlAndMathml'` | `'mathml'` | 公式输出模式：默认原生 MathML + 内置 Latin Modern Math 字体（零 KaTeX 样式开销） |
| `imageAttrs` | `boolean` | `true` | 自动注入 `decoding` 与 `loading` |

[返回顶层选项表](#顶层选项)

## SEO

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `dedupTitle` | `boolean` | `true` | 去掉与站点同名页面的重复 `\| SiteTitle` 后缀 |
| `homeTitle` | `string` | — | 首页自定义 `<title>` |
| `ogMeta` | `boolean` | `true` | 输出 `og:image:type`、`alt`、`secure_url` 与 `twitter:image:alt` |
| `defaultOgImage` | `string` | — | 无 `ogImage` 与构建期 OG 图时的站点默认图 |
| `jsonLd` | `boolean \| FolioJsonLdOptions` | `true` | 首页输出 `Organization + WebSite + Blog`，文档页输出 `BlogPosting + BreadcrumbList` |
| `chinaSocialMeta` | `boolean` | `true` | 输出 `itemprop`、`qq:*`、`weibo:*`、`bdapp:*` 分享标签 |
| `robots` | `boolean \| { extraRules?: string[] }` | `true` | 注入 `/robots.txt`（若站点已定义则自动跳过） |
| `rss` | `boolean \| FolioRssOptions` | `true` | 注入零依赖 `/rss.xml` 与 RSS autodiscovery（若站点已定义则跳过） |
| `noindexUnlisted` | `boolean` | `true` | `unlisted: true` 页面输出 `noindex, nofollow` |
| `keywords` | `string \| string[]` | — | 可选 `<meta name="keywords">` |
| `verification` | `{ google?, baidu?, bing?, yandex? }` | `{}` | 搜索引擎站点验证标签 |

[返回顶层选项表](#顶层选项)

## GEO

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `rawMarkdown` | `boolean` | `false` | 按需开启 `/raw/[...id].md`、`rel="alternate" type="text/markdown"` 与「复制 Markdown / 问问 AI」分裂按钮 |
| `llms` | `boolean \| FolioLlmsOptions` | `false` | 构建后生成 `dist/llms.txt`、`dist/llms-full.txt` 与 `dist/llms/{category}.txt` |
| `mcp` | `boolean \| FolioMcpOptions` | `false` | 开启 Agent 菜单 MCP 入口（`docHref` 默认 `/use-mcp`），并在配置 `outDir` 时生成 `catalog.js` / `bodies.js`（部署见 [`../user/mcp-deployment.md`](../user/mcp-deployment.md)） |
| `author` | `{ name?, email?, url?, github? }` | `{}` | 受限正文政策提示与 `llms.txt` 使用的作者联系信息 |
| `restrictedPolicy` | `string` | — | 自定义 `copyable: false` 且 `printable` 不是 `true`（包括未填写）时的受限正文声明 |
| `restrictedPolicySummary` | `string[]` | — | `llms.txt` 顶部内容使用政策要点列表 |

[返回顶层选项表](#顶层选项)

## Front matter 扩展

通过 `docsSchema({ extend: folioSchema })` 启用以下可选字段（配置代码见 [最小可用配置](#最小可用配置)）：

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `tocCompact` | `[number, number]` | — | `[层级, 每 N 条]` 压缩连续同级 TOC 条目（`0` 表示最深层） |
| `printable` | `boolean` | — | `true` 时生成 `/print/...` 路由并显示打印入口；显式设 `false` 时在「问问 AI」与 MCP 提示词附加受保护约束（省略则视作普通文档） |
| `watermark` | `boolean` | — | 设为 `false` 时在当前页面打印预览中隐藏全局水印 |
| `copyable` | `boolean` | `true` | 是否允许复制正文与导出原始 Markdown（`false` 时启用禁选中与复制守卫，并在「问问 AI」与 MCP 提示词附加受保护约束） |
| `aiReadHref` | `string` | — | 覆盖「问问 AI」提示词中的原文 URL |
| `cover` | `image \| string` | — | 标题上方满宽封面横幅 |
| `contentPassword` | `string` | — | 配合 `encrypted: true` 启用构建期正文加密 |
| `foldQuestionHeadings` | `boolean` | `false` | 启用题目标题下内容折叠 |
| `tags` | `string[]` | `[]` | 标签列表，同时用于相关推荐匹配 |
| `pubDatetime` | `Date` | — | 发布日期，用于侧栏与分类排序 |
| `modDatetime` | `Date \| null` | — | 最近更新时间 |
| `unlisted` | `boolean` | `false` | 从侧栏、分类、RSS 与相关推荐中隐藏并输出 `noindex` |

[返回顶层选项表](#顶层选项)

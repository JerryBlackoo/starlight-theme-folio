# 配置

> 全部选项与默认值见 [`../reference/options.md`](../reference/options.md)。

[English](configuration.en.md) | 中文

## 最小配置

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

## 选项分组

| 分组 | 关键项 | 作用 |
| --- | --- | --- |
| 外观 | `accents` | 四档配色：gray / green / cream / dark |
| 阅读设置 | `prefs` | 宽度、栏位、顶部区域、字体、字号、段落间距 |
| 折叠答案 | `answers` | `data-answer` 样式、顶栏三态按钮与文末汇总 |
| 打印 | `print` | 注入 `/print/[...slug]` 路由 |
| 加密 | `encrypted` | 按需挂载 `EncryptedContent` 客户端解锁脚本 |
| 搜索 | `search` | `page`（默认）或 `native` |
| 分类 | `categories` | 多级分类树、分类页与 sidebar 分组 |
| 导航与页脚 | `nav` / `footer` | 顶栏条目与页脚版权、导航、社交槽位 |
| 语言 | `langPref` | 仅按用户显式选择重定向 |
| Markdown | `markdown` | include / 高亮 / 缩写 / 图片放大 / 图注公式 / Mermaid |
| 超大文档 | `perf` | 正文补丁、`content-visibility`、KaTeX 输出与图片属性 |
| 构建增强 | `build` | OG 分享图、data-store 外置与正文 SVG 优化 |

## 多语言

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

主题自带 en / zh-CN 词条；内容镜像与 sidebar 的 `translations` 由站点负责。

## 字体

中文与西文分开选，入口在阅读设置面板的“字体”分组；内置默认值为 `{ cjk: 'hei', latin: 'mono' }`。非空的 `cjk` / `latin` 数组会替换对应组的内置列表。下面的自定义示例显式选择已注册的 `zhi-song` / `mono`；本地字体文件必须是 woff2：

```ts
folio({
  fonts: {
    default: { cjk: "zhi-song", latin: "mono" },
    cjk: [{ id: "zhi-song", label: "霞鹜新致宋", stack: "'Folio ZhiSong', 'Songti SC', serif", woff2: "assets/fonts/zhi-song.woff2" }],
    latin: [{ id: "mono", label: "等宽", stack: "'Folio Maple Mono', ui-monospace, monospace", woff2: "assets/fonts/maple-mono.woff2" }],
  },
});
```

- 不装随包字体时删掉 `woff2` 字段，只走系统栈，零额外字节。
- 代码块与 kbd 恒用等宽，不跟随西文选择。
- 每个 `woff2` 路径都必须以 `.woff2` 结尾，否则启动报错。

## 构建增强与超大文档

按需开启大文档正文补丁与构建后处理：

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

## 包装组件与路由冲突

- 如需在页脚追加站点自有统计脚本（例如演示站的延迟追踪），在 `starlight({ components: { Footer: "./src/components/SiteFooter.astro" } })` 中包装 `starlight-theme-folio/components/Footer.astro`；主题默认不覆写用户已声明的组件槽位。
- `/search`、`/print/[...slug]` 与 `/categories` 由 `injectRoute` 注入。站点已有同名路由时构建会报错，不会静默覆盖；先改名或关掉对应开关。

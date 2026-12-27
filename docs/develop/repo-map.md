# 仓库地图

> 本文替代单独的总架构册：目录职责在这里，行为细节进 [`../subsystems/index.md`](../subsystems/index.md)。

[English](repo-map.en.md) | 中文

## 主分支（`main`）

```text
.
├── AGENTS.md
├── CONTRIBUTING.md
├── LICENSE
├── THIRD-PARTY-LICENSES.md
├── README.md / README.en.md
├── .changeset/
├── .github/
├── docs/
│   ├── i18n/
│   ├── user/
│   ├── develop/
│   ├── reference/
│   └── subsystems/
├── packages/starlight-theme-folio/
│   ├── package.json        # exports: "." / "./schema" / "./kit" / "./answers" / "./print" / "./categories" / "./build" / "./locale" / "./i18n"
│   ├── index.ts            # plugin entry
│   ├── options.ts          # option schema and validation
│   ├── schema.ts           # front matter extensions
│   ├── i18n/               # en and zh-CN UI dictionaries
│   ├── assets/             # 90 icons/*.svg, Maple Mono, and Latin Modern Math woff2
│   ├── styles/             # palette / fonts / base / scrollbar / layout / chrome / callout / doc-prose / mathml / select-dropdown / kit / answers / print
│   ├── lib/                # reader-prefs / fonts / toc / mobile-nav / select-dropdown / related / url-prediction / answers / categories / ai-prompts / locale / kit
│   ├── markdown/           # remark / rehype plugins (including table-layout & 8-color marker)
│   ├── build/              # prose-patch / data-store / optimize-svg / og / llms / mcp-index
│   ├── components/         # Starlight overrides (incl. PageFrame, MobileMenuToggle, PostRows) and 30 Kit components
│   └── routes/             # injected /search, /print, /categories, /raw, /robots.txt, /rss.xml
└── scripts/                # zero-dependency docs, icon, and content gates
```

## 演示分支（`demo`）

在 `main` 的基础上额外包含演示站 Astro 应用，不复制或改写 `packages/`：

```text
.
├── astro.config.mjs        # bilingual demo config consuming starlight-theme-folio
├── public/                 # static favicon and demo assets
└── src/
    ├── content.config.ts   # docsSchema({ extend: folioSchema }) + repo docs loader
    ├── config/             # demo category tree
    ├── components/
    │   ├── DemoHome.astro  # bilingual splash hero and feature showcase
    │   └── art/            # Anthropic-style SVG illustrations
    ├── content/docs/       # landing, examples, changelog, use-mcp (en + zh)
    └── pages/              # 404 and custom demo routes
```

## 职责

| 路径 | 分支 | 职责 | 不放进来的东西 |
| --- | --- | --- | --- |
| `packages/starlight-theme-folio/` | `main` | 可发布的主题包 | 演示内容、站点统计、站点配置 |
| `docs/` | `main` | 框架文档三件套 | 私有文章、真题、密钥 |
| `scripts/` | `main` | 文档与内容门禁 | 运行时逻辑 |
| `astro.config.mjs` / `src/` | `demo` | 演示站配置、示例、插画与站点统计配置 | 应进包的主题源码 |

## 子系统

全部 12 个子系统的契约文档统一索引在 [`../subsystems/index.md`](../subsystems/index.md)。

# Repository map

> This page replaces a separate architecture volume: directory responsibilities live here, behaviour details live in [`../subsystems/index.en.md`](../subsystems/index.en.md).

English | [中文](repo-map.md)

## Main branch (`main`)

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

## Demo branch (`demo`)

Layers the demo Astro application on top of `main` without duplicating or modifying `packages/`:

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

## Responsibilities

| Path | Branch | Responsibility | Never here |
| --- | --- | --- | --- |
| `packages/starlight-theme-folio/` | `main` | The publishable theme package | Demo content, site analytics, site config |
| `docs/` | `main` | Framework documentation triplets | Private articles, exam papers, credentials |
| `scripts/` | `main` | Documentation and content gates | Runtime logic |
| `astro.config.mjs` / `src/` | `demo` | Demo config, examples, illustrations, and analytics config | Theme source that belongs in the package |

## Subsystems

Contract specifications for all 12 subsystems are indexed in [`../subsystems/index.en.md`](../subsystems/index.en.md).

# AGENTS.md

> 本仓库面向 AI 智能体与人类贡献者共同维护。以下为**强制约定**，违反视为缺陷，提交前修复。
>
> 文档导航见 [`README.md`](README.md)；目录职责见 [`docs/develop/repo-map.md`](docs/develop/repo-map.md)；
> 子系统契约见 [`docs/subsystems/index.md`](docs/subsystems/index.md)；文档协作规则见 [`docs/i18n/README.md`](docs/i18n/README.md)。

## 0. 本 Fork 学习站 Issue 的交付标准（2026-12-26）

学习站任务遵循本 Fork 的 [总跟踪 #1](https://github.com/JerryBlackoo/starlight-theme-folio/issues/1) 和 [F-044 / #45](https://github.com/JerryBlackoo/starlight-theme-folio/issues/45) 当前验收标准：可运行、适用 UI 与参考站基本一致、已提交 PR，即可交付。仅为本 Fork 学习站 Issue 的提交交付标准，不替代上游贡献、正式合并或发布的真实门禁。

- UI 改动：用合法数据或合成 fixture，在独立云端启动实际候选，浏览器操作核心交互，对照参考站主要布局；保留有代表性的截图和结果。若参考站或浏览器无法正常访问，明确记录未核查项，不绕过限制、不伪造截图或声称界面通过。
- 非 UI 改动：执行与改动相关的最小运行、构建或文档检查；在 PR 中写明命令、实际结果和已知限制。纯文档指导无需构建或虚构运行的应用。
- 提交实际改动的 PR，注明目标 Issue（`Refs #...`）、运行方式、基本检查及限制。组合分支验证时注明确切基线和前置 PR；不以尚未合并、独立复核未完成或旧截图全矩阵、像素级差异、全面性能测试为提交交付阻塞条件。原站答案按来源保留，不要求学术正确性复核。
- 不降低数据权利、访问控制、隐私、许可或实际分支保护要求。严禁向本 Fork、CI、制品或公开演示上传未授权正文、私人资料、相关截图、凭据或专有代码；公共示例仅使用合法公开内容或合成 fixture。不得绕过站点限制、修改要求检查或虚报 CI 通过。
- 提交交付与合并、发布是不同状态。既有严格检查及其草稿 PR（例如 #56、#57、#58）保留原有用途；是否合并仍以实际仓库规则、必要安全检查及明确授权为准。本指导不修改工作流、分支保护或其它 PR。
- 所有开发、运行、验证与提交在独立云端环境进行，不依赖用户电脑、远程桌面、本地终端或本地服务。

## 1. 中文文档标点（强约束）

中文正文中的引号必须使用全角中文引号：`“ ” ‘ ’`，不得使用半角 `" '`；中文散文标点使用全角 `，；：？！`。

- 适用：`.md` 与 `.mdx` 中的中文段落夹注、题干式强调、中文引文。
- 不适用（保留 ASCII）：围栏代码块与行内代码、HTML / JSX / Astro 属性（含多行 `code=` / `markdown=` 属性）、YAML / JSON front matter、URL 与路径、Markdown 链接 title、纯英文短语。
- 扫描：`node scripts/check-cjk.mjs`（同时检查 `.md` 与 `.mdx`），命中 `[\u4e00-\u9fff]["']` 或 `["'][\u4e00-\u9fff]` 即违规。
- 修复：按代码围栏状态分段替换 `"` → `“`/`”`，替换后核对成对位置。

## 2. 中文排版（强约束）

- 中英文之间、中文与数字之间加空格：`在 Astro 上`、`共 20 个`。
- 数字与单位之间加空格：`10 Gbps`；角度与百分比不加：`90°`、`15%`。
- 全角标点与其他字符之间不加空格；不重复堆叠标点符号。
- 使用全角中文标点；完整英文句子与数字用半角字符。
- 专有名词保留官方大小写：`GitHub`、`TypeScript`、`Starlight`、`Astro`、`Pagefind`、`Shiki`、`KaTeX`。
- 链接两侧留空格：`请 [提交 issue](#) 之后`。
- 标题只用 `#` 起始，禁止 Setext（`===` / `---`）风格。
- **禁止使用中点 `·`（U+00B7）或全角中点 `・`（U+30FB）作为中文标题、分类名或正文中的并列 / 属性分隔符**：优先由分类树承载维度；同行区分时改用全角括号「（示例）」、顿号「、」、斜杠 `/` 或空格（外国人名音译如「威廉·莎士比亚」、书名篇名间隔、数学乘号与代码内除外）。

## 3. 约定式提交与模块拆分（强约束）

格式 `<type>(<scope>): <subject>`，遵循 [Conventional Commits 1.0.0](https://www.conventionalcommits.org/zh-hans/v1.0.0/)。

- type：`feat` / `fix` / `docs` / `style` / `refactor` / `perf` / `test` / `build` / `ci` / `chore` / `revert`。
- scope：`theme`、`chrome`、`theme-select`、`fonts`、`categories`、`routes`、`search`、`answers`、`print`、`markdown`、`kit`、`code`、`watermark`、`mindmap`、`analytics`、`build`、`docs`、`i18n`、`ci`、`deps`。
- subject 简明扼要（英文仓库主线统一英文），不超过 72 字符，不以句号结尾。
- 一次提交只做一个功能或一个模块；跨模块改动拆成多次原子提交；格式化 / 依赖升级不与功能混提。

## 4. 组件、样式与交互硬规则（强约束）

- **`.not-content` 隔离与 `.folio-prose-slot` 重入**：所有自定义 UI 组件根节点必须带 `not-content`，内部按钮 / 标签 / 标题 `margin: 0 !important`。支持正文嵌套的容器（`<AccordionItem>` / `<Tabs>` / `<Preview>` / `<Callout>` / `<Card>` / `<Column>` / `<RichTable><Cell>` / `<EncryptedContent>`）正文槽挂 `.folio-prose-slot` 重入 Starlight 排版流，展开或切页时派发 `folio:container-reveal` 触发内嵌滑块、Mermaid 与思维导图重绘。
- **零原生 `<select>`**：全站与独立全屏壳严禁使用原生 `<select>` / `<option>` 与 `HTMLSelectElement`；所有下拉选择器一律使用 `SelectDropdown.astro` + `lib/select-dropdown.ts`（`role="listbox"` + `.tab-glider` + 固定定位视口防裁切，支持纯图标模式 `icon`），禁止用原生 `<label>` 包裹 `<SelectDropdown>`。通过 `npm run check:select` 门禁检查。
- **全站下拉菜单平滑过渡（强制）**：所有下拉菜单与浮层（`ThemeSelect`、`LanguageSelect`、`ReaderPrefs`、`SelectDropdown`、`PageTitle` 动作菜单、`Header` 答案菜单、代码复制分裂菜单等）必须接入 `lib/popover-manager.ts` 与 `[data-folio-popover]`，具备互斥关闭、`@starting-style` / `allow-discrete` 平滑显隐，以及翻向 / 缩放 / 切 Tab / 显隐分区时的 `animatePopoverBounds` 位置与长宽平滑过渡（遵循 `prefers-reduced-motion: reduce`）。
- **图标不内联图形**：图形只存在于 `assets/icons/*.svg`（导图工具图标以 `mm-*.svg` 命名），组件用 `<use href={iconHref(...)} />` 引用，通过 `npm run check:icons` 校验；禁止在组件内手写 `<path>` / `<circle>` 图形。
- **Callout 统一规范**：普通提示块在 `.md` / `.mdx` 中统一使用 Starlight 原生 `:::note[标题]`（样式由 `styles/callout.css` 跨屏幕与 `/print/` 同源接管）；多块嵌套提示（含列表 / 表格 / 代码）在 `.mdx` 中使用 Kit `<Callout type="note|info|tip|warning|danger|summary">`，同页勿混用裸 HTML 提示框。
- **三态表格与 `RichTable` / `table` DSL**：普通数据表用 GFM，自动接入 `rehype-table-layout` 智能列宽与 `html[data-folio-table]` 三态（`wrap` / `full` / `scroll`）；含合并单元格 / 逐边边框 / 着色 / 格内代码的复杂表在 `.mdx` 使用 `<RichTable>`/`<Row>`/`<Cell>`，在 `.md` 使用 ```` ```table ```` DSL，禁止手写带内联浅色背景的裸 HTML `<table>`。
- **代码高亮与 Split Button 复制**：代码块必须标注语言；默认采用贴合 `palette.css` 的 `"folio"` 语义 CSS 变量主题，并可在调色盘与阅读设置中无刷新切换 Shiki 预设（0 KB 运行时 JS）；复制按钮采用分裂按钮，支持一键复制纯文本或带浅色纸面样式的富文本（Word / RTF），原地对勾反馈且按钮尺寸不得抖动。
- **Tab 组与锚点直达**：一律使用 `data-sliding-tabs` + `data-glider-active` + 共享 `.tab-glider`；`<Tabs>` 原生支持 URL `#hash` 锚点直达（命中 Tab 或其内部任意元素 `#id` 时自动展开对应 Tab 链路并滚动定位）。
- **卡片**：`text-decoration: none !important`（禁虚线下划线）；列宽弹性；打印时 `break-inside: avoid`。
- **滚动条**：全局 4px 细滚动条（`styles/scrollbar.css`，thumb 18% 前景色，hover 32%）；桌面目录等局部容器不得用 `scrollbar-width: none` 破坏可见细滚动条。
- **滚动驱动动效**：`animation-timeline` / `animation-range` 必须全量拆成 longhand，禁止 `animation` 简写。
- **视图过渡**：新增 `transition:name` 必配 `transition:animate="initial"`；列表项与详情页 `PageTitle` 统一使用规范化路径键 `toTransitionName(pathname)`，并配合 `collectDuplicateTransitionNames` 消除同页重名中止；`astro:before-swap` 包装 `event.swap` 保持主题与字体属性。
- **Starlight 版本**：`scopedStyleStrategy: "where"`，锁定 `peerDependencies: @astrojs/starlight >=0.43 <1`。

## 5. 内容与主题契约（强约束）

- **文章 `description` 编写规范**：`description` 用于标题区副标题、`og:description`、OG 分享图、RSS 与 `llms.txt` / MCP 检索摘要，**必须聚焦内容本身**：
  1. 直接概括知识点、能力边界、模块或场景，不复述标题；
  2. 严禁元叙述与制作套话（如「1:1 转写」「完整复刻」「系统梳理」「本页介绍……」「This page covers…」）；
  3. 确需标注出处时放句首并以全角分号 `；` 隔开；
  4. 通过 `npm run check:desc` 检查提示。
- **折叠答案**：正文必须写 `<details data-answer>`，禁止裸 `<details>`；答案不得泄漏到题面可见处；一键展开由顶栏按钮提供，正文禁止手写控件块。
- **打印与统一水印**：`print` 选项默认关闭，开启才注入 `/print/[...slug]` 并检测路由冲突，非打印页不接管 `Ctrl+P`；打印预览与导出 PDF 表格默认全宽、`box-sizing: border-box`、图片 3 档控制（`compact`/`auto`/`full`）。`watermark` 默认关闭；开启后由 `lib/watermark.ts` 单一内核统一驱动 `/print/`、思维导图实时预览、SVG/PNG/JPG/PDF 与离线 HTML 导出，确保预览即导出。
- **TOC**：默认 `tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 4 }`；排除 `_top` 合成根；H2→H4 跳档时 5px 列留白不补悬空线；`tocCompact` 非法值静默忽略。
- **ThemeSelect & ReaderPrefs**：四色纸墨主题（`gray` / `green` / `cream` / `dark` + `system`）+ 12 档 Shiki 代码主题预设（默认 `folio`）；中文 / 西文字体独立切换，随包字体仅允许 `.woff2`；字号与块间距滑块默认值对齐（行高 `2.05`、块距 `1.3em`）。
- **分类 / 归档 / 标签 / 搜索**：多级分类树由站点配置提供，分类页与 sidebar 同源消费；`/archives`、`/tags`、`/tags/[tag]` 按配置按需注入且严格按 locale 隔离；`/search` 页保留 Pagefind 1.6 独立页并带请求 token 防旧结果覆盖；所有聚合页设 `pagefind: false`。
- **`FullscreenShell` 与思维导图（MindMap）**：独立全屏壳 `FullscreenShell.astro` 同步站点四色主题、字体、细滚动条与按需 MathML 样式，适配 `100dvh` 与 iOS 安全区，并复用统一统计入口 `scheduleFolioAnalytics` 上报访问。思维导图支持 ```` ```mindmap ```` 围栏与 `<MindMap />` 及可选 `/mindmap` 工作台（切换结构 / 主题 / 导入 / 重置时通过 `trackFolioPageview` 上报带 Query 的虚拟 PV）；所有导入与导出器按需动态 `import()`；严格执行 MathML 白名单净化、URL 协议白名单、ZIP 解压上限与嵌套深度上限；独立 SVG / Raster / PDF / 离线 HTML 导出必须内联外链图、按需内嵌 Base64 字体与 MathML 样式并保持与预览一致的水印。
- **统计、虚拟 PV 与内容导出降级**：
  - Umami 追踪脚本（`script.js` → `recorder.js`）通过 `lib/umami-stats.ts` 的 `scheduleFolioAnalytics` 在 `Footer.astro` 与 `FullscreenShell.astro` 统一空闲单次延迟注入，尊重 `umami.disabled="1"`；页脚公开统计数字在进入页面一刻立即单次拉取（文案「浏览量 / 在线」，英文 `Views / Online`），不做后台轮询，不受 `umami.disabled` 屏蔽。交互工作台在 `history.replaceState` 切换筛选 / 视图状态后调用 `trackFolioPageview(url, title)` 上报虚拟页面浏览（初始化不上报、自动与首屏及切页去重、脚本未就绪时入队冲洗）。
  - MDX 内容导出统一走 `build/mdx-degrade.ts`（零外部依赖单遍词法扫描，跳过围栏代码块、行内代码与 LaTeX 数学公式，将 30 个 Kit JSX 组件降级为纯正 Markdown）：`/raw/[...id].md` 对 `.mdx` 保留 front matter 与 `<details data-answer>` 后再算 ETag；`llms*.txt` 与 MCP 语料经 `cleanMarkdownBody` 复用同一引擎并展开折叠块。

## 6. 公式、性能与构建规范（强约束）

- **0 JS MathML 公式**：`perf.katexOutput` 默认 `"mathml"`，构建期直接输出原生 MathML 并配合 `Latin Modern Math` WOFF2，零 KaTeX 客户端 JS 与隐藏重复副本；禁止无故切回 `"html"`（会丢失无障碍文本）。
- **内联 SVG 与资源优化**：可选 `build.optimizeSvg` 在构建后对正文内联 SVG 跑 SVGO（禁用 `cleanupIds` 与 `removeDesc` 保留 `aria-labelledby` 语义）；分享图 OG 通过 Satori + Resvg 生成。
- **CDN 分层缓存**：静态部署站应配置 `public/_headers` 分层缓存策略（`/_astro/*`、`/_pagefind/*` 与 `/fonts/*` 长期 `immutable`；`/og/*` 与图片 `7d` + `30d` SWR；HTML 与 `/raw/*` 短缓存 + SWR）。

## 7. 命名与依赖（强约束）

- 命名空间：CSS 变量 `--folio-*` / `--fc-*`、类名 `folio-*`、`data-folio-*`、localStorage `folio-*`。仓库内不得出现 `--bu-` / `cp-` / `celplume-` 残留。
- 新增依赖需说明用途与替代方案；构建增强依赖（`satori`、`sharp`、`@resvg/resvg-js`、`svgo`）保持 optional peer。
- 第三方资产（字体、图标、语法主题、开源算法）逐项登记 `THIRD-PARTY-LICENSES.md`。

## 8. 构建与验证门（强约束）

以下是通用主题的完整构建、验证与合并检查流程；学习站 Issue 的 PR 提交交付适用第 0 节。实际仓库要求的检查以及安全和许可约束不得跳过或虚报：

1. `npm run format:check` / `npm run lint` — Prettier 与 ESLint 通过。
2. `npm run check` — `astro check` 零错误零警告。
3. `npm run check:docs` — 双语配对、中文排版（`.md`/`.mdx` + 禁 `·`）、答案防泄漏、图标完整性、零原生 `<select>`、`description` 规范全过。
4. `npm pack --dry-run`（包目录）与演示站 `npm run build` + Playwright 实机验证通过。

## 9. 文档协作与禁止事项（强约束）

- `main` 分支仓库文档三件套：`foo.md`（中文）+ `foo.en.md`（英文）+ `foo.i18n.yaml`（仅由 `npm run i18n:write` 生成，禁止手改）；两语言结构同构。
- 不提交 `node_modules/`、`dist/`、`.astro/`、`temp/`。
- 不把 BrushUp 的私有文章、图片、真题、域名、密钥带进本仓库。
- 不并存两套实现（禁止新旧组件双轨并存）；迁移一次切干净。

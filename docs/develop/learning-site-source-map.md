# 学习站源码映射

[English](learning-site-source-map.en.md) | 中文

F-002 的首轮阅读覆盖固定 `main` 树的全部 468 个文件路径：345 个文本文件完整阅读，123 个生成、二进制或第三方资产文件逐项记录排除原因。完整路径、字节数、Git blob、SHA-256、阅读者和状态见 [机器台账](learning-site-source-ledger.json)。这份记录提供源码事实与开发入口；F-001 前置依赖、独立验收、CI 和 PR 合并仍是独立门禁，不能据此关闭 Issue。

## 固定基线与范围

| 项目 | 固定值 | 核验范围 |
| --- | --- | --- |
| Fork | `JerryBlackoo/starlight-theme-folio` | 本次阅读的主仓库 |
| `main` commit | `c344c50cd7b2c18b60886414b2be22f6b651b6b6` | 2026-12-26 再次查询 GitHub，仍为该提交 |
| `main` tree | `e7598ce197ad9af899b6157ebf800c34e9783868` | 非截断递归树，468 个 blob |
| 上游 | `excniesNIED/starlight-theme-folio` | 仅比较已固定的 `demo` 树与版本声明 |
| 上游 `demo` commit | `90453c0a893ecd93c6b22a9fd987d5fefbd58875` | 543 个 blob；不等同于本仓库 `main` |
| 上游 `demo` tree | `d2d39d595b5952e463cecd58502325c0bddf8875` | 与 Fork 的共有文件逐 blob 比较 |

来源是 [Fork 提交](https://github.com/JerryBlackoo/starlight-theme-folio/commit/c344c50cd7b2c18b60886414b2be22f6b651b6b6) 和 [上游演示提交](https://github.com/excniesNIED/starlight-theme-folio/commit/90453c0a893ecd93c6b22a9fd987d5fefbd58875)。云端工作副本按 Git blob 和大小逐项核验；本地重建的 Git 历史没有作为远端提交依据。

本台账描述上述不可变基线，不把本次新增的说明文档或后续 PR 自动计入已读范围。基线外路径必须另行读取和登记。阅读与验证全部在独立云端完成，不依赖用户电脑或其本地服务。

## 阅读台账

| 状态 | 数量 | 范围与含义 |
| --- | --- | --- |
| `READ_FULL` | 345 | 完整读取安全文本；包括实现、配置、脚本、工作流、文档与许可文本 |
| `EXCLUDED_GENERATED` | 28 | 26 个 `.i18n.yaml`、`bun.lock`、生成的 `html-viewer-runtime.ts` |
| `EXCLUDED_BINARY` | 3 | 随包 WOFF2 字体；核验字节和许可，不声称检查字形 |
| `EXCLUDED_THIRD_PARTY_ASSET` | 92 | 90 个 SVG 图标、`file-tree-icons.js` 和 `icons-internal.js` 的许可资产数据 |
| `PARTIAL` / `UNREAD` | 0 | 固定树内没有把部分阅读或未知路径记为已读 |

`READ_FULL` 是首轮语义阅读状态，不表示无缺陷或通过浏览器测试。345 项中，339 项由实施阅读者完成，`lib/mindmap/layout/` 的 6 项由另一位阅读者完成，台账保留独立的 `read_by`、完整行范围与职责。后者不是整个 F-002 的独立验收，也不代表不同 GitHub 账号的审批。

排除仅适用于生成输出、二进制和已登记许可的图形数据。`scripts/build-mindmap-html-runtime.mjs` 与其第一方输入 `lib/mindmap/export/html-viewer-entry.ts` 均完整阅读，未以生成运行时的排除规则跳过源实现。图标适配器、文件树处理器、导入导出、净化器和布局算法均仍在阅读范围内。资产来源见 [第三方许可](../../THIRD-PARTY-LICENSES.md)。

## 装配与数据流

以下路径均相对于 `packages/starlight-theme-folio/`。入口 [index.ts](../../packages/starlight-theme-folio/index.ts) 调用 [options.ts](../../packages/starlight-theme-folio/options.ts) 的解析器，在 Starlight 配置阶段合并组件、样式和 UI 字典，同时保留站点显式覆写的组件。Astro 集成随后注入可选路由与构建处理，Vite 插件提供 `virtual:starlight-theme-folio/config` 和 `virtual:starlight-theme-folio/fonts.css`。虚拟模块是当前包的装配产物，不需要另建第二套配置来源。

| 入口或路径 | 已追踪的职责 | 后续改动的边界 |
| --- | --- | --- |
| `index.ts`、`options.ts`、`schema.ts`、`types.d.ts` | 选项归一化、虚拟模块、Astro 钩子、路由注入、front matter 与类型契约 | 先确认开关、默认值、locale 和站点覆写，再调整消费方 |
| `components/Head.astro`、`ThemeProvider.astro`、`ThemeSelect.astro` | 首屏主题与阅读偏好引导、主题模式、SEO 和显式语言偏好 | 首屏与 Astro 切页须遵守同一属性和存储契约 |
| `components/Header.astro`、`ReaderPrefs.astro`、`lib/reader-prefs.ts` | 顶栏菜单、页面工具、阅读宽度与栏位、字体、字号、间距、答案默认态 | 复用选择器、滑块与状态应用逻辑；菜单外观不能替代持久化验证 |
| `lib/popover-manager.ts`、`select-dropdown.ts`、`sliding-indicator.ts` | 互斥浮层、键盘关闭、定位和尺寸过渡、自定义列表选择 | 遵守零原生 `select` 和减弱动效契约 |
| `components/PageFrame.astro`、`Sidebar.astro`、`SidebarSublist.astro`、`MobileMenuToggle.astro`、`lib/mobile-nav.ts` | 页面壳、分类侧栏、移动导航与焦点/滚动生命周期 | 分别验证桌面与移动操作，避免切页后残留监听器 |
| `components/MarkdownContent.astro`、`PageTitle.astro`、`lib/needs-katex.ts`、`question-fold.ts` | 正文挂载、文章工具、按需公式资源、题目段落折叠 | 正文、答案、复制与导出策略必须由现有契约驱动 |
| `components/BlockToc.astro`、`MobileTableOfContents.astro`、`lib/toc.ts` | 目录分层、活动范围、紧凑条目和滚动联动 | 长引言、跳级标题、折叠容器与回到顶部需要真实页面验证 |
| `styles/`、`lib/fonts.ts`、`font-loader.ts`、`code-themes.ts` | 纸墨令牌、字体隔离与按需加载、代码主题、响应式布局 | 使用现有令牌；源码颜色值和截图视觉表现须分别核验 |
| `markdown/`、`lib/kit/`、`components/kit/` | Remark/Rehype 扩展、30 个公开 Kit 组件、容器与交互运行时 | 保留 `.not-content`、`.folio-prose-slot` 和 `folio:container-reveal` |
| `lib/answers.ts`、`answers-detect.ts`、`answers-appendix.ts`、`lib/print-shell.ts`、`print/index.ts` | 答案模式、提取与分表、打印壳、图片和表格偏好 | 使用原创题目覆盖题面/答案边界，不从阅读结论推断打印正确 |
| `lib/categories.ts`、`tags.ts`、`locale.ts`、`related.ts`、`url-prediction.ts` | 分类路径、标签、语言归属、相关推荐和旧路径预测 | 与聚合页和搜索的 locale 过滤保持同源 |
| `routes/search.astro`、分类/归档/标签路由、`components/PostRows.astro` | Pagefind 独立搜索、聚合列表、分类过滤和列表外观 | 聚合页不进入 Pagefind 正文；请求 token 与空态需操作验证 |
| `build/content-index.ts`、`build/mdx-degrade.ts`、`lib/ai-prompts.ts` | 文档索引、MDX 词法降级、正文限制判定、AI/MCP 提示词 | 内容索引的字符串 front matter 与运行时布尔标记要分清 |
| `build/llms.ts`、`mcp-index.ts`、`routes/raw-md.ts`、`rss.xml.ts`、`robots.txt.ts` | LLM/MCP 语料、原始 Markdown、RSS 和机器人规则 | 按开关、内容限制及站点配置生成，不能默认全量公开正文 |
| `build/prose-patch.ts`、`data-store.ts`、`optimize-svg.ts`、`og.ts` | 正文选择器补丁、数据外置、SVG 与 OG 构建处理 | 构建产物与正文语义仍需单独核验 |
| `components/Footer.astro`、`FullscreenShell.astro`、`lib/umami-stats.ts` | 共享追踪调度、虚拟 PV、入页公共计数读取流程、页脚和独立壳 | 区分追踪退出与公开统计读取，避免误改隐私偏好语义 |
| `lib/watermark.ts` | 打印、思维导图预览与导出的共享水印解析和绘制 | 预览与各导出格式采用同一配置来源 |

正文导出链路是内容源经 `content-index.ts` 索引，再由 `mdx-degrade.ts` 处理支持的 JSX 与折叠内容，供 LLM/MCP 构建器消费；`raw-md.ts` 复用降级引擎并按自己的输出契约保留 front matter。`isAiPromptGuarded` 与 `isBodyRestricted` 是不同判定，不能互换。完整路径对应的读取状态以机器台账为准。

## 思维导图源码链

思维导图不是仅有一个渲染组件。以下模块已经纳入首轮阅读，但导入、编辑、导出与移动端交互尚不能据此记为通过。

| 路径前缀 `lib/mindmap/` | 职责 |
| --- | --- |
| `types.ts`、`operations.ts`、`storage.ts`、`idb-images.ts`、`sanitize.ts` | 文档结构、不可变编辑操作、草稿与图像存储、净化边界 |
| `mount.ts`、`editor.ts`、`panels.ts`、`outliner.ts` | 阅读页挂载、工作台生命周期、面板与大纲编辑 |
| `drag.ts`、`pan-zoom.ts`、`shortcuts.ts`、`search.ts` | 指针与触摸拖动、缩放/平移、快捷键、查找替换 |
| `measure.ts`、`renderer.ts`、`themes.ts`、`code-tokens.ts` | 节点测量、SVG 渲染、主题及代码令牌 |
| `layout/index.ts`、`layout/shared.ts` | 可见测量树、结构派发、浮动节点、边界/概要/关系线与全局包围盒 |
| `layout/tree.ts`、`timeline.ts`、`fishbone.ts`、`radial.ts` | 树形、时间轴、鱼骨与径向布局；时间轴沿输入顺序排布，不负责解析或排序日期 |
| `import/parsers.ts`、`markdown.ts`、`xml-adapter.ts` | 格式检测、各格式导入、Markdown 与 XML 适配 |
| `export/formats.ts`、`image.ts`、`fonts-embed.ts`、`pdf-writer.ts` | 文档格式、图像/矢量/PDF、外链图与字体内嵌 |
| `export/html.ts`、`html-viewer-entry.ts` | 离线 HTML 生成与其第一方交互入口；生成 bundle 单独排除 |

布局链路为 `MindMapDocument` 与主题进入 `computeLayout`，构造可见测量树，再派发到结构算法，最后补齐按文档顺序计算的边界与概要、关系线和全局范围。径向避让与关系线位置选择使用有限启发式；阅读不能证明任意密集输入都无重叠。普通节点的 `forceExpandAll` 与嵌套图的展开/深度条件也应按调用方契约分别验证。这些是验证边界，不是已确认的产品缺陷。

## 上游与版本差异

两个固定树共有 468 个路径，其中 464 个 blob 相同，4 个不同：`bun.lock`、根 `package.json`、`scripts/i18n-check.mjs` 和 `tsconfig.json`。上游演示树新增 75 个文件，没有删除 Fork 基线文件。**整个 `packages/` 逐 blob 相同**；不需要为获取演示应用复制第二套主题源码。

新增文件包括 Astro 配置、演示路线文档、静态资源、`src/components/`、分类配置、内容 loader、双语示例、思维导图数据和 404 页。机器台账记录完整差异路径；只核对了树和版本的这些新增文件没有记为逐文件语义已读。

| 声明 | 固定基线值 |
| --- | --- |
| 主题包版本与许可 | `0.1.0`、`MIT` |
| Node / Bun | `>=22.23.4` / `1.4.4` |
| 根开发依赖 Astro / Starlight | `^7.4.12` / `^0.43.1` |
| 主题 peer Astro / Starlight | `>=7.0.0 <8` / `>=0.43.0 <1` |
| Pagefind override / TypeScript | `1.6.0` / `^6.0.3` |

以上是固定 `package.json` 的声明，不把版本范围当成当前安装版本，也不把上游演示分支当成本仓库的构建验收结果。

## 修正的文档假设

| 原说明或假设 | 源码事实与本次修正 | 来源 |
| --- | --- | --- |
| 61 个图标、20 或 22 个 Kit 组件 | 当前是 90 个 SVG 资产、30 个公开 Kit 导出 | `assets/icons/index.ts`、`components/kit/index.ts` |
| 默认字体为 `song` / `serif`；自定义示例默认 ID 未注册 | 内置默认是 `hei` / `mono`；非空自定义列表替换对应组，示例改选已注册的 `zhi-song` / `mono` | `lib/fonts.ts` |
| 默认字体永不依赖列表顺序 | 自定义默认 ID 不存在时，先找内置默认 ID，再回退到列表第一项 | `resolveFontsConfig` |
| `umami.disabled` 同时阻止公共计数请求 | 只退出追踪脚本和虚拟 PV；此偏好不禁用公开计数读取，配置完整且未命中缓存时在入页触发一次读取流程（无轮询），不表示只有一个 HTTP 请求 | `lib/umami-stats.ts` |
| 完整版权字符串自动更新年份 | 完整字符串原样显示；只有 `brand` 路径生成的年份元素自动更新 | `components/Footer.astro` |
| 记住语言后，任意不匹配的前缀都会跳转 | 只在站点根入口为已选择的有效非空 locale 跳转，保留 Query 和 Hash | `components/Head.astro` |
| 正文限制必须同时显式设置 `copyable: false` 与 `printable: false` | 条件是 `copyable === false` 且 `printable !== true`，含未填写 `printable` | `lib/ai-prompts.ts`、`build/content-index.ts` |

更正对应 [选项参考](../reference/options.md)、[令牌参考](../reference/tokens.md)、[配置指南](../user/configuration.md)、[仓库地图](repo-map.md) 与 [术语表](../i18n/terminology.md)。本工作包不修改运行时行为；可能需要浏览器复现的源码疑点另行验证，不能把静态观察写成已修复。

## 验证与回滚

台账校验必须同时比较 GitHub 固定树的路径集合、blob SHA 和字节数，再用实际文件重新计算 Git blob 与 SHA-256；计数不符、未知路径或缺失排除原因都不能通过 T-002。双语文档按 `docs/AGENTS.md` 生成配对记录，运行 `check:docs`、格式与 lint 门禁。现有 CI 还执行 Astro 类型检查、图标门禁和 `npm pack --dry-run`；只有存在 `astro.config.mjs` 才构建站点，`main` 的条件跳过不能当作浏览器通过。

本工作包只变更文档和台账，没有独立可操作的 UI 改动，因此不新增冒充功能验收的截图。已有合成站浏览器证据仅属于其对应提交和测试范围；后续功能仍按 F-001、F-003、F-041 至 F-044 的依赖保留参考/前/后截图、操作断言与独立看图复核。CI 的实际 run、固定 PR head 和审阅结果记录在 PR，F-001 未完成期间保持 F-002 未验收。

回滚时撤销本工作包的文档提交，并同步恢复双语镜像、生成记录、索引入口和台账；没有运行时迁移或站点数据回滚步骤。后续基线更新必须追加新的阅读范围，不覆盖本次固定提交的历史事实。

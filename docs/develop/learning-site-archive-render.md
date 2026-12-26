# 受控归档正文与 MathML 页面

[English](learning-site-archive-render.en.md) | 中文

## 范围与真实输出

F-009 将 F-006 实际观察到的公开当前版本接入既有 Astro 与 Folio Markdown 管线，并生成可打开的学习站页面。实现复用 F-007 元数据投影，保留来源、数据集版本、原始正文 SHA-256、分类路径及搜索排除设置。它不另建 Markdown 引擎，不运行外来 MDX，不从来源 URL 下载内容。

原创示例位于 `fixtures/archive-render-fixture.mjs`。构建时先把固定公开包写入私有临时目录，实际调用 `activateArchive`，再通过当前版本读取器渲染，最后删除本轮临时目录。`src/pages/fixtures/archive/[documentId].astro` 输出两篇正文及三个不可用页面。示例明确标注原创合成资料，不从失败的真实输入回退到示例。

| 路由后缀 | 实际输出 |
| --- | --- |
| `doc-math` | 行内恒等式、矩阵、分段公式、GFM 表格、TypeScript 代码及图形源码降级 |
| `doc-note` | 保留换行及字面符号的普通文本笔记 |
| `doc-catalog` | 只有目录元数据，没有正文 |
| `doc-no-parse` | 缺少解析许可，阅读视图不可用 |
| `doc-question` | 已登记题目尚缺结构化答案契约，阅读视图不可用 |

所有页面位于 `/fixtures/archive/` 下，复用 `StarlightPage` 外壳与 `CodeBlock`，没有第二套页头。页面之间提供真实链接，来源地址仅作为文本显示。搜索与页面机器人索引保持关闭。

## 当前版本与许可

`readCurrentArchivePackage` 复用原读取过程，在同一次完整版本校验中返回已拥有的公开包字节。原 `readCurrentArchive` 继续只返回元数据。每次读取重新验证当前指针、目录、文件、原始哈希、全部表、引用、许可与 F-006 内容准入；返回值描述所观察的版本，不声称读取结束后仍是最新版本。

读取不切换当前版本，也不触发外部请求。调用者可以修改自己的字节副本，但不能把它当作新许可凭证。`renderCurrentArchive` 只接受存储目录，通过实际读取器取得包，并使用 F-007 的完整包投影入口。未激活目录返回明确空状态；损坏目录抛出错误，不虚构空站。

渲染要求正文已随包交付且具有 `parse_body` 许可。未交付或缺少解析许可的记录不会输出正文、正文哈希或渲染元数据。0.1.0 题目表只有题位与字节范围，没有可靠的题干和答案分隔；含已登记题位的文档先显示不可用状态，不推测答案边界。

## 既有管线与保真

应用调用 `createFolioMarkdownPlugins` 与 `createMarkdownProcessor`，保留 `remarkMath`、默认 MathML 输出、既有标记和表格布局。导入配置关闭文件包含、外部媒体、Mermaid、思维导图和富表格 DSL 等尚未验收的扩展。F-006 对原始 HTML、JSX、front matter 和嵌入图片的拒绝规则不变。

公式原始 LaTeX 随 MathML 的 `annotation` 保留，正文哈希始终绑定原始字节。KaTeX 诊断明确使渲染失败，不能只靠某个错误 CSS 类判断成功。普通文本不经过 Markdown 解释，字面美元符号与星号保持可见。

代码节点转换为解析器生成的占位符，再由既有 `CodeBlock` 输出高亮与复制控件。原始代码不交给 MDX、模块加载器或模板求值。图形围栏保留为普通代码并给出提示，不宣称已支持交互图形。未知 JSX 和复杂答案嵌套仍未支持，不静默删除后宣称保真。

单次最多处理 64 篇文档，每篇正文不超过 2 MiB，累计不超过 8 MiB；另有限制 AST 节点、深度、代码块和 HTML 输出大小。超过上限明确失败，不截断内容。

## 构建与浏览器证据

```bash
node --test tests/archive-*.test.* tests/learning-content-schema.test.ts
bun test tests/render-current-archive.test.ts
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --target ES2022 --module ESNext --moduleResolution bundler --allowImportingTsExtensions --allowJs --strict --skipLibCheck --types node packages/starlight-theme-folio/types.d.ts src/lib/archive-renderer.ts src/lib/archive-render-fixture.ts tests/render-current-archive.test.ts
bun run check
bun run check:docs
bun run build
```

构建写出 `.astro/archive-render-receipt.json`，记录真实激活、前后相等的当前指针、清单及原始输入指纹和页面状态。该文件只含原创示例事实，不是生产内容许可证明。

既有 `archive-import.yml` 保留原导入门禁与固定 F-041 适用页面验证，并增加正文测试和前后两阶段实机任务。修改前阶段构建固定 F-006 与 F-007 组合父提交，实测新路由为 404；修改后阶段构建候选，检查公式、表格、来源、复制、片内跳转、滚动、刷新、普通笔记、权限状态和搜索排除。

桌面与手机、灰色与深色均使用独立云 Chromium。捕获继续调用固定 F-041 工具，保留操作、连续相同采样、原图、trace、源码与运行身份。代码及构建通过不能替代看图；尚未执行或被取消的步骤不算通过。

## 未完成验收与回滚

参考站对应功能的完整视口和交互矩阵尚缺，参考状态明确为空。修改前的 404 和原创示例图不能替代参考截图。真实许可资料、题目答案结构、复杂组件、图片、交互图形、全站覆盖与 F-009 整体验收仍需后续工作。独立复核、父 PR、F-041～F-044 与实际账号审批保持原门禁。

回滚删除本工作包的新增读取入口、渲染模块、原创页面、测试、文档和工作流扩展，恢复原元数据读取实现。公开包、不可变版本目录、激活历史和当前指针格式不改变；不删除用户存储，不自动切换到历史许可版本。

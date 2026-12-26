# 术语表

> 文档与代码注释统一用下表译名；代码标识符不译。新增术语先在这里登记，再用于正文。

[English](terminology.en.md) | 中文

| 中文 | 英文 | 说明 |
| --- | --- | --- |
| 主题 | theme | Starlight 插件的视觉与组件层 |
| 主包 | main package | 默认开启的入口 |
| 子入口 | subpath | `./answers`、`./print`、`./schema`、`./kit`、`./categories`、`./build` |
| 配色方案 | accent scheme | 灰 / 绿 / 米 / 深四档 |
| 跟随系统 | system | 由 `prefers-color-scheme` 决定亮暗 |
| 主题选择器 | ThemeSelect | 覆写 Starlight 组件的项目风格下拉菜单 |
| 阅读设置 | reader settings | 宽度、栏位、顶部区域、字体、字号、段落间距 |
| 折叠答案 | answer folding | `<details data-answer>` 契约 |
| 答案三态 | three-state toggle | 顶栏页面级收起 / 展开 / 隐藏 |
| 打印壳 | print shell | 独立 HTML 的打印页 |
| 页内目录 | table of contents (TOC) | 右栏与顶栏共用条目口径 |
| 组件库 | Kit | 30 个 MDX 组件 |
| 设计令牌 | design token | CSS 变量，`--folio-*` |
| 超大文档优化 | large-document optimization | `perf.*` 正文补丁、屏外渲染与资源减重 |
| 配对记录 | consistency record | `.i18n.yaml`，由脚本生成 |
| 门禁 | gate | 提交前必须通过的检查 |
| 演示站 | demo site | `demo` 分支消费主包构建的站点 |
| 构建增强 | build enhancements | OG、data-store 外置、SVG 优化 |

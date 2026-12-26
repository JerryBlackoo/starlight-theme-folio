# 开发文档

> 代码强制约定见 [`../../AGENTS.md`](../../AGENTS.md)；目录职责见 [`repo-map.md`](repo-map.md)。

[English](index.en.md) | 中文

## 分支定位

- **`main` 分支**：承载可发布主题包 `packages/starlight-theme-folio/`、框架文档三件套 `docs/`、零依赖门禁脚本 `scripts/` 与 CI 配置。
- **`demo` 分支**：基于 `main` 派生，通过 workspace 依赖消费主包，承载演示站 Astro 应用（`astro.config.mjs`、`src/`、`public/`）、插画、示例页与演示站页脚统计；不复制也不单独修改主题源码。

## 工作流

1. 确认改动归属：主题源码与文档落 `main`，演示站专属改动落 `demo`。
2. 改代码时同步更新对应文档三件套（中文 + 英文 + `.i18n.yaml`）。
3. 按分支运行 [`testing.md`](testing.md) 的验证门。
4. 按约定式提交按模块拆分，一次提交只做一件事。

## 学习站数据导入

- [公开数据包暂存与原子激活](learning-site-archive-import.md)：F-006 的原始字节校验、惰性文本准入、版本切换与故障恢复。

- [受控归档正文与 MathML 页面](learning-site-archive-render.md)：F-009 的当前版本读取、既有 Markdown 管线、可读状态和真实浏览器验收。

## 首页数据

- [首页公开目录数据](learning-site-home-data.md)：已验证快照的分类去重、登记题目统计、时间缺失状态与目录比较。
- [当前资料库首页](learning-site-homepage.md)：真实当前存储的首页统计、不同空态、可信学习入口与逐状态截图。

## 应用导航

- [学习站导航](learning-site-navigation.md)：现有路由入口、响应式外壳、修改前后浏览器证据与回滚。

## 练习模式与交互状态

- [原创样例练习模式](learning-site-practice.md)：阅读与练习切换、提交、重做及页面退出边界。

## 常用命令

```bash
bun install
bun run check
bun run lint
bun run format:check
bun run check:docs
```

在 `demo` 分支上额外运行 `bunx astro build` 与 `bunx astro check` 验证完整演示站与 Pagefind 搜索索引。

## 分工边界

- **主题源码**：进 `packages/starlight-theme-folio/`，由插件入口统一装配。
- **演示站**：只在 `demo` 分支的 `astro.config.mjs` 与 `src/` 维护，消费主包与 `docs/` 文档，不放私有文章与截图。
- **文档**：进 `docs/{user,develop,reference,subsystems}`，按 i18n 契约配对。
- **门禁脚本**：进 `scripts/`，零依赖优先；新增依赖需在提交说明写理由。

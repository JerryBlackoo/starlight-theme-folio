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

## 常用命令

学习站独立云端浏览器测试与证据规则见 [`learning-site-browser-tests.md`](learning-site-browser-tests.md)。

参考、修改前、修改后三阶段合成截图与变更台账见 [`learning-site-visual-evidence.md`](learning-site-visual-evidence.md)。

逐功能差异、真实故障检出与修复报告见 [`learning-site-visual-reports.md`](learning-site-visual-reports.md)。

逐功能验收、独立审阅与合并阻塞规则见 [`learning-site-acceptance-gate.md`](learning-site-acceptance-gate.md)。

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

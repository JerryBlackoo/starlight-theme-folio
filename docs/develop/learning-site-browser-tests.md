# 学习站浏览器测试

[English](learning-site-browser-tests.en.md) | 中文

## 范围与依赖

本工作包对应 F-041（Issue #42），使用 F-004（PR #47）的原创合成站点。它是浏览器测试设施，不代表参考站视觉等价或其他功能已经验收。当前堆叠到 `feat/f004-synthetic-learning-site`；父工作包通过独立验收后，目标调整为 `learning-site`。通用主题源码和发布包保持原有行为。

新增的唯一直接开发依赖是锁定的 `@playwright/test@1.66.1`，用于真实浏览器操作、断言、截图和 trace。执行需要 Node 24、Bun 1.4.4，以及对应 Playwright 版本的 Chromium。运行器在独立云端启动站点，测试固定访问 `127.0.0.1:4173`，不复用已有服务，也不接受生产站地址。

## 运行与单功能复跑

```sh
bun install --frozen-lockfile
bunx playwright install --with-deps chromium
bun run check:e2e
bun run test:e2e:gate:unit
bun run build
bun run test:e2e
bun run test:e2e:feature '@F041.shell' --project=desktop-light
bun run test:e2e:feature '@F041.input' --project=mobile-dark
bun run test:e2e:gate
```

常规矩阵为 1440×900 桌面和 390×844 手机仿真，各自覆盖浅色和深色。每项使用全新的浏览器上下文，实际点击配色菜单，验证主题在导航和刷新后保留。手机仿真不等于物理手机验收。

`F041.shell` 从首页点击阅读链接，检查答案展开前后、数学内容、滚动和刷新；`F041.input` 实际输入搜索词，检查结果、刷新恢复、点击结果、无结果和清空状态。成功步骤附有截图及元信息，断言失败使常规命令非零退出，没有重试掩盖首次失败。

## 稳定性与证据

测试使用固定浏览器包、视口、设备比例、英文区域、UTC 和减少动态效果偏好。首页断言覆盖正文、五个列表项、链接及页脚署名。截图等待字体就绪与主题过渡结束，再在每次原始截图前等待两个动画帧；六次以内必须得到两张连续且字节完全相同的 PNG。所有未经修改的尝试与捕获证明保留在 `capture-attempts/`，稳定性失败时同样保留；成功步骤图片是最后一张稳定原图的精确副本。不设置缺陷遮罩或像素宽容阈值，内容可见性优化保持启用。测试拒绝站点以外的网络请求，并将任何尝试作为失败报告；不会访问第三方参考站或提交个人学习数据。

成功步骤的 PNG 和 JSON 记录功能编号、阶段、实际 Git HEAD、四个合成应用文件的 SHA-256、URL、主题、视口、浏览器与运行时版本、时间及截图哈希。每项测试保留 Playwright trace，失败额外保留失败截图和 JSON/HTML 报告。捕获证明记录尝试路径与哈希、字体及文档就绪状态、减少动态效果偏好和主题过渡状态。生成物在 `test-results/` 和 `playwright-report/`，不进入 Git；CI 制品保留 30 天，长期证据须另行保存后再验收。

每次截图还记录 `scroll.x`、`scroll.y`，以及全页或视口截取范围，并断言捕获期间位置没有变化。滚轮步骤等待浏览器到达按页面边界限制的目标坐标，断言表格标题已经进入视口，再截取当前视口。刷新后，测试明确返回 `(0, 0)` 再做全页截图；这验证刷新后的主题与答案状态，不宣称验证滚动恢复。常规矩阵的四个项目共生成 28 张成功步骤截图，另附每次捕获的原图。

GitHub Actions 在独立 Ubuntu 24.04 运行器检出 PR 的实际 head SHA、冻结安装、构建和执行矩阵，并在失败时上传已有证据。构建或基础设施失败仍是失败，不能作为浏览器通过。证据只有原创合成内容；私人参考图不进入公开制品。

## 验证失败门禁

```sh
FOLIO_E2E_GATE_PROBE=1 bun run test:e2e --project=desktop-light
```

这条原始命令应退出 1。探针先完成真实点击、输入与刷新，然后断言一个故意不存在的标题。`test:e2e:gate` 单独运行并验证这条失败命令：必须恰好只有预期断言失败，且保留非空 trace 和 PNG，才生成 `test-results/gate-proof.json`。浏览器无法启动、前置操作失败、额外错误、缺证据或错误地退出 0 都会使验证器失败。验证器成功仅证明失败传播有效；常规矩阵必须独立通过。

每次顺序运行验证器前，先删除上一次探针的输出、HTML 报告和证明文件，再要求新报告的顶层 `errors` 数组存在且为空。即使预期断言及其制品同时存在，全局初始化或清理错误也会导致拒绝；重复执行不能复用旧 trace 或截图。

`test:e2e:gate:unit` 使用 Node 内置测试运行器和隔离临时目录，覆盖正常证据处理、重复运行清理、全局错误拒绝及缺少全局错误字段。带标记的文件字节仅用于文件系统测试；真实浏览器验收仍使用独立的 Chromium 矩阵和故意失败探针。

## 独立复核与回滚

复核者下载对应 head SHA 的 CI 制品，核对截图、JSON 哈希、断言输出、失败探针报告和 trace，必要时用上面的单功能命令复跑。实施者不得自评关闭 Issue。F-001/F-002 的完整调查、F-042 的三组基线、F-043 的视觉差异和 F-044 的独立合并门禁仍须分别完成。

回滚时整体撤销本工作包，恢复依赖锁和配置；F-004 的合成应用、主题包及已有 CI 检查不变。测试没有生产数据或部署副作用。

实现依据：[Playwright CI](https://playwright.dev/docs/ci)、[Web server](https://playwright.dev/docs/test-webserver)、[记录选项](https://playwright.dev/docs/test-use-options)。

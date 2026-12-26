# 学习站三阶段截图证据

[English](learning-site-visual-evidence.en.md) | 中文

## 范围与前置条件

本设施对应 F-042 的 T-042 合成页面演示。它复用 [F-041 浏览器设施](learning-site-browser-tests.md)，以同一套采集器分别启动真实基线 checkout 和候选 checkout，生成参考、修改前、修改后三组截图。参考组明确标记为 `synthetic-baseline`，只使用原创合成正文及仓库已登记许可的主题资产。

这项基础设施不改变主题或合成页面。F-001 的真实参考调查、F-003 的完整视觉与交互基线及其许可边界继续保留。无法访问、没有截图或操作失败均应明确记录；本流程不接受外部参考 URL，也不提供绕过访问或许可限制的路径。现有真实参考观察、私人截图和学习记录不得移入本制品。

本轮仅有桌面与移动视口的浅色、深色四项目。绿色、米色、其他浏览器和完整功能矩阵仍是后续范围；F-043 的视觉差异、故障注入及 F-044 的独立合并门禁也未由本设施替代。没有独立验收与前置依赖完成记录时，Issue 保持开放。

## 三阶段与命名

| 阶段        | 实际应用源码                               | 作用                                         |
| ----------- | ------------------------------------------ | -------------------------------------------- |
| `reference` | PR 基线的完整 commit SHA                   | 原创合成参考组，不代表真实参考站             |
| `before`    | 同一个基线 SHA，重新启动服务与浏览器上下文 | 独立执行修改前操作，不能复制参考组冒充新截图 |
| `after`     | PR 候选的完整 commit SHA                   | 在候选源码上重复相同步骤                     |

采集器来自候选提交，页面服务器的工作目录来自相应源码 checkout。测试读取实际 `git rev-parse HEAD`，检查跟踪文件没有修改，并单独记录采集器 SHA。计划中的四个合成输入哈希由 `git show SHA:path` 读取提交对象计算，采集时从实际文件重新计算并逐项匹配。

每次运行创建 `folio-visual-运行编号-尝试编号` 独占目录。已有根目录、阶段目录或台账都会被拒绝，不清理、不重用失败证据。目录包含 `plan.json`、每阶段的 `phase.json`、`results.json`、`tests/项目/`，以及最终 `ledger.json`。每项目的规范截图名是 `F042.capture-阶段.png`，旁边保留元信息、操作与许可记录、全部原始连续采样及 Playwright trace。

## 元信息与真实操作

四项目为 `desktop-light`、`desktop-dark`、`mobile-light`、`mobile-dark`。桌面视口为 1440 × 900，移动视口为 390 × 844，DPR 为 1，语言为 `en-US`，时区为 `UTC`，开启减少动效。移动项目启用移动布局与触摸支持；浅色实际选择 `gray`，深色选择 `dark`。

每次真实操作依次检查源提交、进入 `/fixtures/reading/`、断言正文与公式及表格、点击主题菜单并确认焦点、展开和关闭答案、滚动到页脚并确认在视口内，再回到声明的 `(0, 0)` 捕获位置。记录包含每步通过后的 UTC 时间、URL、视口、主题、滚动位置、浏览器 / Playwright / Node 版本、四个输入哈希、实际源码与采集器 SHA。

截图复用 F-041 的完整页面采集：字体就绪、主题过渡结束、每张前等待两帧，最多保留六次原图，要求末尾连续两张逐字节相同才生成规范截图。全部原样 PNG 和失败 trace 都保留，不裁掉问题、不遮罩，也不提高像素容差。页面错误和外部网络请求由 F-041 自动 fixture 拒绝。相同图片仍可能同时为空白；正文断言和稳定采样均不能取代独立查看原图。

许可字段固定为原创合成正文、仓库许可资产、`THIRD-PARTY-LICENSES.md` 登记与 `public-synthetic-only`。脱敏字段明确写明未处理，因为本样例不含私人记录或外部参考截图。这是本采集范围的声明，不是自动判定其他资料许可的工具。

## 执行与证据校验

`.github/workflows/visual-captures.yml` 在独立 GitHub Actions runner 内安装锁定依赖和 Chromium，分别构建基线与候选，启动自己的预览服务，连续完成三阶段。PR 使用实际 base SHA 和 head SHA，手动运行要求完整基线 SHA。下列命令也仅用于独立云端 checkout；`BASE_DIR` 与 `HEAD_DIR` 必须是两个已构建的真实 checkout。

```bash
node scripts/visual-capture-bundle.mjs init "$EVIDENCE_ROOT" "$RUN_ID" \
  "$BASE_SHA" "$HEAD_SHA" "$BASE_DIR" "$HEAD_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" reference "$BASE_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" before "$BASE_DIR"
node scripts/visual-capture-bundle.mjs run-phase "$EVIDENCE_ROOT" after "$HEAD_DIR"
node scripts/visual-capture-bundle.mjs compile "$EVIDENCE_ROOT"
bun run test:visual:unit
```

编译器要求每阶段恰好四个项目，全部首次通过，无跳过、重试、意外结果或全局错误。它校验阶段先后与本轮时间、源 SHA、提交内输入哈希、截图和原图的真实字节哈希、附件与原文件一致性、连续采样证明、操作步骤、许可与脱敏字段。缺失、空文件、越界路径或符号链接直接失败。PNG 签名与尺寸、ZIP 签名仅是格式初检；并未声称完整解码或验证 trace 内每项事件。

成功只写入 `EVIDENCE_COMPLETE_REVIEW_PENDING`。台账记录每组截图、元信息、trace、原始采样和报告的相对路径、字节数与 SHA-256，并将计划和三阶段事件哈希连接起来。该链用于发现记录内容变化，不是签名、审阅批准或真实性的独立来源。单元测试中的程序生成图片与格式模拟文件只验证拒绝逻辑，真实浏览器证据必须来自实际 CI。

下载并解压后，用原 CI 运行器的证据根目录核对报告中的绝对附件路径。请先按 GitHub 产物回执核对 ZIP 摘要，再在独立工作区执行以下命令。

```bash
node scripts/visual-capture-bundle.mjs verify "$EXTRACTED_BUNDLE" "$RUNNER_EVIDENCE_ROOT"
```

该命令重放原台账的生成时间与文件校验，逐字节比较台账，保留报告和截图原件。已解压目录中的符号链接、目录逃逸和跨阶段附件均会被拒绝。保留归档台账作为历史记录，另按下文目视核对截图。

## 独立复核与变更台账

复核者需要确认 CI checkout 的实际 SHA 与计划一致，查看十二张规范原图及必要原始采样，核对正文、表格、页脚、主题和操作断言，检查 trace、报告及文件哈希，再记录具体差异与处理结论。基线与候选页面未改变时，相同画面是预期结果；不能据此宣称已复刻真实参考站或完成其他功能。

每个新基线或修复使用新提交与新运行目录，保留旧制品身份和差异说明，不覆盖旧图片或改写历史台账。工作流无论采集是否成功都会尝试上传已有诊断，制品保留 30 天；需要长期复核的原始制品应在到期前保存到授权资料库并登记制品编号与整体哈希。失败的部分制品不得被标注为完整三组证据。

PR 应记录依赖的基线 PR、精确候选 SHA、运行链接、制品编号、台账哈希、十二图索引、独立复核结论与仍未满足的前置条件。实施者不得自行关闭 Issue。F-043 差异策略、F-044 审阅及实际合并仍分别执行。

## 回滚

撤销本工作包即可移除独立工作流、采集配置、台账脚本、测试和命令入口；F-041 采集实现与主题源码保持原状。保留此前运行制品和已发表复核记录，回滚也应登记提交与原因。失败修复重新创建证据根目录，禁止删掉旧 trace 后在同一目录重新标注通过。

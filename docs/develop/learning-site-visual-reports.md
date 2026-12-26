# 学习站逐功能视觉差异报告

[English](learning-site-visual-reports.en.md) | 中文

## 范围与依赖

本设施对应 F-043 的 T-043，依赖 [F-041 浏览器设施](learning-site-browser-tests.md) 和 [F-042 三阶段证据](learning-site-visual-evidence.md)。它在原创合成阅读页上实际制造布局和答案交互故障，要求比较器与浏览器断言检出，再撤掉注入、重新执行完整操作，留下参考、修改前、故障及修复后的原始证据。

本工作包不改变主题或正文，不增加依赖。截图与 PNG 解码均由已经锁定的 Playwright / Chromium 执行。F-001 的真实参考调查、F-003 的完整视觉与交互基线及许可、F-044 的独立合并门禁继续保留；没有据此宣称真实参考站等价、所有功能完成或准许合并。父 PR 和未完成 Issue 保持开放。

## 阶段与真实故障

| 阶段 | 应用源码 | 实际行为 |
| --- | --- | --- |
| `reference` | 固定基线 SHA | 首次真实操作与完整页面截图 |
| `before` | 同一基线 SHA | 新上下文重新操作，不能复制参考图 |
| `layout-defect` | 固定候选 SHA | 在浏览器测试上下文为正文增加 `36px` 顶部内边距 |
| `interaction-defect` | 同一候选 SHA | 阻止答案摘要第一次点击的默认展开，原可见性断言实际失败 |
| `after` | 同一候选 SHA | 全新上下文不再注入故障，重新操作与截图 |

`tests/visual/report.spec.ts` 导入未改动的 F-042 操作测试，附加采集钩子与明确的合成故障。修改没有写入应用文件。真实修复机制是移除注入并创建新浏览器上下文，报告记录 `repairRound: 1`。这演示检出和恢复能力，不冒充主题缺陷的修复提交。

布局场景仍运行原正文、公式、表格、主题、焦点、答案及页脚断言，像素比较必须检出偏移。交互场景不使用 `test.fail`，原断言、JSON 结果和 trace 保持失败。仅当四项目都确实在指定答案可见性断言失败，且没有全局错误、其他失败、跳过或重试时，故障检测步骤才接受该负例。任意服务器错误、字体不一致或其他失败均不能冒充“成功检出”。

每个故障先执行真正以非零状态退出的比较命令，再由 `detect` 校验失败类型和四项目证据。负例报告始终是 `FAIL`，检测收据明确 `acceptance: false`。前一故障未正确检出时，不允许进入下一场景；干净修复后的图和断言必须全部通过。

## 可比较性与阈值

桌面 `1440 × 900`、移动 `390 × 844`，分别覆盖浅色 `gray` 与深色 `dark`，DPR 为 `1`，语言 `en-US`，时区 `UTC`，减少动效。每张图保留原 F-041 连续两次完全一致的稳定采样和完整原图。

像素比较要求四个正文 / 配置 fixture 哈希、视口、主题、浏览器 / Playwright / Node 版本、操作系统标识、提交中的全部 WOFF2 字体字节、已加载字体信息和实际字体响应字节一致。字体来自实际提交和本次构建产物，不能只记录名称后假定一致。

固定策略为 `channelTolerance: 0`、`allowedChangedPixels: 0`，不遮罩、不裁剪、不缩放、不排除抗锯齿边缘。比较完整 RGBA 像素，报告改变像素数、比例和包围区域。不同完整页面尺寸也是差异；为生成诊断画布，只在较小图外添加透明空白，不缩放或丢弃任一原图像素。差异图中红色表示改变像素，灰色仅是派生诊断底图；完整原始 PNG 保持原样。

输入不一致时，不计算像素结论，仅输出外壳水平几何和令牌差异并标记需要独立结构审阅。正文导致的高度、页脚纵向位置不会被当作跨正文外壳等价依据。该路径不能自动通过像素门禁，不能用“不可比较”掩盖故障。

## 证据与逐功能报告

`F043.layout` 与 `F043.interaction` 分别记录其故障、修复轮次和三阶段证据。两项演示共享同一合成阅读页及 F-042 真实操作链，明确保留原 `F042.capture` 捕获标识，不将同一张图伪称为另一次拍摄。

独占根目录包含顶层 `plan.json`、`clean/` 下的原 F-042 三阶段目录及台账、`probes/` 下的两类故障、`reports/` 下的逐项目差异图和报告，以及最终 `report.json`。每个阶段还有真实子进程退出码、执行顺序与结束时间。捕获时间由 `beforeEach`、`afterEach` 的实际 UTC 端点夹定，并受阶段启动和子进程结束约束；不把 Playwright 超时槽累计的 `duration` 当作墙钟结束，也不增加时间容差。

每个比较保留两侧原图、元信息、字体 / 环境、组件几何、颜色 / 排版令牌、真实断言状态与错误、截图哈希、连续采样证明和 trace。原图、附件、采样、报告与差异文件按实际字节登记 SHA-256；路径越界、符号链接、空文件、旧目录或覆盖报告均被拒绝。哈希用于完整性核对，不是签名或审阅批准。

最终报告仅在参考对修改前、参考对修复后、修改前对修复后三组比较全绿时写入 `SYNTHETIC_DETECTION_AND_REPAIR_PASS_REVIEW_PENDING`。它仍要求独立查看原图和断言；两张相同空图不能证明完整内容，稳定采样与代码编译也不能替代看图。

## 独立云端执行

`.github/workflows/visual-reports.yml` 在独立 GitHub Actions runner checkout 精确基线和候选，安装锁定依赖，构建两站，启动自己的预览服务。它不连接用户设备或用户本地服务。下列操作同样仅用于独立云端 checkout。

```bash
node scripts/visual-report.mjs init "$ROOT" "$RUN_ID" "$BASE_SHA" "$HEAD_SHA" "$BASE_DIR" "$HEAD_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" reference "$BASE_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" before "$BASE_DIR"
node scripts/visual-report.mjs run-phase "$ROOT" layout-defect "$HEAD_DIR"
node scripts/visual-report.mjs detect "$ROOT" layout-defect
node scripts/visual-report.mjs run-phase "$ROOT" interaction-defect "$HEAD_DIR"
node scripts/visual-report.mjs detect "$ROOT" interaction-defect
node scripts/visual-report.mjs run-phase "$ROOT" after "$HEAD_DIR"
node scripts/visual-report.mjs compile "$ROOT"
bun run test:visual:unit
bun run test:visual:report:unit
```

PNG 解码使用浏览器 Canvas，纯像素算法同样由 Node 单元测试调用。单元测试中的数组和报告样本只验证算法与拒绝契约，不是实际浏览器证据。CI 无论成功或失败都尝试上传已有原图、失败 trace 和诊断，保留 30 天；长期复核材料应及时保存到授权资料库。

## 独立验收与回滚

独立复核者需查看四项目的干净三阶段图、布局故障图、交互故障图及差异图，核对真实点击与失败断言、两个非零比较退出、修复后的完整重跑、全部来源与哈希，并明确未解决差异。不得因为负例检测步骤成功，就把失败的功能本身标记为通过。

PR 必须注明精确候选 SHA、父 PR、实际 CI、制品编号 / 整体哈希、原图与报告索引、独立结论和未满足依赖。修改任何捕获或比较规则后创建新运行目录，保留旧失败材料。撤销本工作包可移除 F-043 工作流、配置、脚本、测试和文档；原 F-041 / F-042 采集器与应用源码保持原状，已发表证据与审阅记录继续保留。

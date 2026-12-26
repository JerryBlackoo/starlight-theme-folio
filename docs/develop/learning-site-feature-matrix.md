# F-001 功能基线矩阵（阶段性）

[English](learning-site-feature-matrix.en.md) | 中文

状态：`REFERENCE_PARTIAL`。本表区分历史桌面观察、公开索引线索与拟议测试。项目实现、移动端、前后截图对比和独立验收均未完成。不能作为关闭 Issue 的依据。

仓库基线：`main@c344c50cd7b2c18b60886414b2be22f6b651b6b6`。参考侧基线观察时间为 2026-12-26 00:10—00:13（UTC+8，约）；末次浏览器文档视口测量为 1363 × 936 CSS px。此前页面共用同一浏览器会话，但未分别测量。本轮未使用真实移动设备或模拟移动视口。

## 状态图例

- `OBSERVED_UI`：仅观察到界面入口和控件。
- `OBSERVED_INTERACTION`：执行了原站交互，并观察到预期状态；本轮仅改变云浏览器外观设置，结束时恢复原值，不提交学习记录。
- `OBSERVED_EMPTY_FIXTURE`：仅观察空数据状态。
- `OBSERVED_INTERACTION_EMPTY_FIXTURE`：只读交互，但仅覆盖空数据状态。
- `LINK_OR_INDEX_ONLY`：仅有入口或公开网页索引证据，未实操对应功能。
- `NOT_TESTED`：本轮没有实际验证。
- 所有行的本地实现状态与独立验收状态均为 `NOT_TESTED`。

## 证据与测试入口

每个 `feature_id` 以原计划编号开头。例如，`F-012.header` 对应 Issue #13 和验收项 `T-012`。每个操作均需单独断言与截图。各行列出测试入口和预期检查，证据只覆盖已注明的观察范围。横线表示缺少参考证据。未确认路由的条目列出拟议测试环境。花括号表示路由模板。工程依赖仅列项目要求。后备方案不改变原验收条件。

- `F001-REF-01` 至 `F001-REF-08` 沿用上述桌面会话记录，缺少可供独立复核的截图哈希。
- 2026-12-26 约 09:41—09:43（UTC+8）仅核对公开索引中的页面文本。各页面的索引版本可能不同，本轮未取得设备、主题、视觉或交互结果。
- `IDX-01` 对应 `/` 的页首、页末和阅读设置文本。导航项目随页面及版本变化，页眉和页脚位置仍需实机核验。
- `IDX-02` 分别核对 `/posts/`、`/tags/`、`/archives/`、`/categories/` 和 `/search/`。不同抓取版本的数量可能不一致，本地统计以当前数据清单为准。
- `IDX-03` 对应 `/posts/graduate-entrance/english/word-atlas-guide/` 的学习入口链接。`IDX-04` 对应下表语音工作台路由的操作说明。两者均不能证明实机行为或提供资料复制许可。

## 云端桌面交互证据

2026-12-26 10:09—10:11（UTC+8）在独立云浏览器实测，视口为 1363 × 936 CSS px。以下为参考侧观察，不是 Fork 的实现验收；手机、平板及其他视口仍未测试。截图只保存在私有证据空间，公开表保留不透明编号和 SHA-256。稳定截图均为 344 × 751 px 的设置面板局部，不含题面或学习记录。

| 证据 | 相对路由 | 操作与可见断言 | 截图 SHA-256 |
| --- | --- | --- | --- |
| `F001-CLOUD-01` | `/` | 点击绿色；选中态为真，根节点 `data-theme=green`。 | `aa48f7040b0644003c6d9c53f6f8256ab01cd0954325c7ebc797a3ccb8278322` |
| `F001-CLOUD-02` | `/` | 点击米色；选中态为真，参考端根节点实际为 `data-theme=light`，不得当作 Fork 的 `cream` 契约证明。 | `222a38d72f07b60cc6d85b97120dee761c1833a950b4b7e48b6bf67d947cac96` |
| `F001-CLOUD-03` | `/` | 点击深色并读取稳定界面；选中态为真，根节点 `data-theme=dark`。刷新后与点击文章进入 `/posts/` 后仍为深色。 | `acd4c5b86b133df0bb8645be1a4f2d693932f13fec090a2501d02e5b2eace71d` |
| `F001-CLOUD-04` | `/posts/` | 恢复灰色；选中态为真，根节点 `data-theme=gray`。随后按 `Esc`，弹层不可见且焦点回到外观设置按钮。 | `d5fe288c563ce78aac3c985f07c927f4a58cd2000580fecb1ddf00cce119994c` |

两次初始截图未作为有效视觉证据：灰色截取框偏移，深色截图在主题过渡期间变形。保留失败记录，重新测量弹层边界并查看稳定截图后才继续。等待不带尾斜杠的 `/posts` 一度超时，随后实际地址核实为 `/posts/`；这是测试预期修正，不是网站导航失败。其余三色的逐色刷新及切页、浮层互斥、触屏、全部断点和本地前后对照仍待执行。

## 首页、导航与检索

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-011.home`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/12) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | 核对介绍、分类卡片和最近更新。逐一跳转，按数据版本核算文章、分类与题数。 | 用含重复题位的合成清单分别统计题目与出现次数。 |
| [`F-012.header`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_INTERACTION` | F001-REF-01 + IDX-01 + F001-CLOUD-03 | 本轮点击桌面页头文章入口，实际进入 `/posts/`，深色保持。分类、错题、搜索的逐一点击及焦点仍待核实。 | 入口不显示时记录视口和菜单状态，单独核验目标路由。 |
| [`F-012.footer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | 从页脚进入标签、归档并返回。核对链接实际所在区域。 | 若布局变动，按设备记录新位置，保留此前索引记录。 |
| [`F-012.drawer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `NOT_TESTED` | — | 手机展开菜单、切换路由，重新打开后用 `Esc` 关闭并检查焦点回到触发器。 | 缺真机时注明模拟视口，另测触屏。 |
| [`F-013.tree`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/14) | `/categories/` | `LINK_OR_INDEX_ONLY` | F001-REF-07 + IDX-02 | 从分类总览进入 `/categories/{scope}/{topic}/`，逐层核对面包屑、卡片和去重计数。 | 用深层、空类、多归属及未分类样例检查漏项。 |
| [`F-014.posts`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/posts/` | `OBSERVED_UI` | F001-REF-01 + IDX-02 + F001-CLOUD-03 | 本轮从桌面页头进入文章页，看到列表入口与侧栏。尚未测试翻页、刷新、返回、排序、重复项和每页条数。 | 以跨页合成数据覆盖同日和缺日期条目。 |
| [`F-014.tags`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/tags/` | `LINK_OR_INDEX_ONLY` | IDX-02 | 点击一个标签，比较列表、计数和返回后的筛选状态。交叉筛选能力待核。 | 用重叠标签和空结果测试，未见交叉筛选则单列为拟新增。 |
| [`F-014.archives`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/archives/` | `LINK_OR_INDEX_ONLY` | F001-REF-06 + IDX-02 | 打开日期分组并进入文章，核实有无日期过滤和分页。 | 在合成归档中单列无日期条目，未知规则留待复核。 |
| [`F-030.shortcut`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/` | `LINK_OR_INDEX_ONLY` | IDX-01 | 检查 `Ctrl+K` 提示，按键后核实搜索焦点与关闭行为。 | 若浏览器接管快捷键，保留按键失败证据，另测点击入口。 |
| [`F-030.query`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/?q={query}` | `OBSERVED_INTERACTION` | F001-REF-02 | 曾输入关键词并看到地址和结果摘要变化。复测中文连续输入、清空、无匹配和返回。 | 用延迟倒序的两个合成查询检查旧结果覆盖。 |
| [`F-030.filter`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/` | `LINK_OR_INDEX_ONLY` | F001-REF-02 + IDX-02 | 曾见筛选与继续加载控件。切换分类、加载更多并检查移动端返回状态。 | 用多页合成索引核对重复和权限边界。 |
| [`F-031.question`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/32) | 本地合成题目索引 | `NOT_TESTED` | — | 从题目检索入口按题干、年份或公式文本搜索，核对题位锚点和多个来源。 | 只验证文本或已定义的规范化匹配，数学等价另行核验。 |

## 阅读、显示与打印

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-015.article`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/16) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 | 打开长文，按目录锚点跳转，折叠侧栏后检查滚动位置与遮挡。 | 用多级标题和长标题检查桌面三栏与窄屏抽屉。 |
| [`F-016.popover`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`、`/posts/` | `OBSERVED_INTERACTION` | F001-REF-05 + F001-CLOUD-04 | 本轮点击打开设置，按 `Esc` 关闭后弹层不可见，焦点回到触发器。键盘打开与浮层互斥仍待测试。 | 在隔离浏览器中复测，保留用户设置。 |
| [`F-016.theme`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`、`/posts/` | `OBSERVED_INTERACTION` | IDX-01 + F001-CLOUD-01～04 | 本轮逐一切换四色并查看稳定局部图；深色刷新和切页保持，最后恢复灰色。米色内部值实际为 `light`。其余逐色持久化仍待测试。 | 逐色记录缺失的状态，不用系统主题代替。 |
| [`F-016.layout`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | IDX-01 | 分别测试宽度、布局、顶部区域、表格三态、字体、字号和段距的改变、重载与重置。 | 用同一篇合成长文逐项截图，未测量的默认值保持未知。 |
| [`F-009.math`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/10) | `/posts/{article}/` | `NOT_TESTED` | — | 打开含公式、中文、矩阵和嵌套答案的文章，展开答案检查截断及原式保真。 | 在本地用合成公式比对原始 LaTeX 和 MathML。 |
| [`F-010.assets`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/11) | `/posts/{article}/` | `NOT_TESTED` | — | 打开图片、附件及内部链接，核对加载状态、路径和许可。 | 无许可时只测获准的来源链接，记录缺件。 |
| [`F-032.print`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/33) | `/posts/{article}/` | `NOT_TESTED` | — | 进入打印预览，核对五个模式下分页、答案附录、长表格与公式，检查普通页 `Ctrl+P`。 | 仅导出合成试卷，受限内容不打印。 |
| [`F-033.kit`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/34) | `/posts/{article}/` | `NOT_TESTED` | — | 展开嵌套组件，缩放导图并检查图表重绘、媒体加载及导出。 | 未知组件降级为静态说明并逐项标记。 |

## 作答、错题与学习记录

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-018.mode`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/19) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 + IDX-01 | 切换展开、折叠、汇总、隐藏、练习，检查答案可见性、刷新和切页。 | 使用内含答案的合成文章，练习提交前检查泄漏。 |
| [`F-019.lifecycle`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/20) | `/posts/{article}/` | `NOT_TESTED` | — | 开始、取消、重复提交再重做，连续切页 50 次检查监听器和记录数。 | 用合成试卷和隔离存储逐步回放。 |
| [`F-020.objective`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/21) | `/posts/{article}/` | `NOT_TESTED` | — | 分别用鼠标和键盘提交单选、多选、判断，检查漏选、超选、乱序与重做。 | 以合成选项集合核对结果，未知答案不判分。 |
| [`F-021.blank`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/22) | `/posts/{article}/` | `NOT_TESTED` | — | 在多个空格中输入文本和公式，检查空答案、容差边界和原式回显。 | 未确定等价性时转人工核对。 |
| [`F-022.self`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/23) | `/posts/{article}/` | `NOT_TESTED` | — | 填写解答、证明或程序草稿，对照解析自评，刷新后核对跳过与重做。 | 仅在合成题保存文本草稿，不执行用户代码。 |
| [`F-023.progress`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/24) | `/posts/{article}/` | `NOT_TESTED` | — | 从答题卡跳至未答、错题和待复核题位，核对进度和答案汇总。 | 用同题多处出现和子题验证分母。 |
| [`F-026.empty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `OBSERVED_EMPTY_FIXTURE` | F001-REF-03 | 曾见空态和视图入口。全新配置打开错题页，核对计数、提示和可用操作。 | 使用空白隔离配置，保留现有历史。 |
| [`F-026.by-doc`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/docs` | `OBSERVED_INTERACTION_EMPTY_FIXTURE` | F001-REF-04 | 此前切换后路由与选中态一致，仅见空数据。复测刷新、返回及多文章分组。 | 直接打开失败时从错题总览切换，分别记录两条路径。 |
| [`F-026.nonempty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `NOT_TESTED` | — | 在合成文章答错，按学科、题型和次数筛选，跳回原题并标记掌握后恢复。 | 缺少可提交环境时只查空态，非空链路保持未测。 |
| [`F-027.retry`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/28) | `/mistakes/` | `NOT_TESTED` | — | 按掌握状态创建队列，退出后恢复重做。检查每次新增作答和历史记录。 | 用空队列和合成历史覆盖边界。 |
| [`F-028.notes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/29) | `/posts/{article}/` | `NOT_TESTED` | — | 编辑笔记、收藏与标记，刷新、跨来源查看、确认删除并检查公开索引。 | 只操作可丢弃的合成记录。 |
| [`F-024.storage`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/25) | 浏览器隔离配置 | `NOT_TESTED` | — | 写入合成作答后重启浏览器，检查升级、配额不足与存储不可用。 | 在独立浏览器配置中模拟失败，不改个人资料。 |
| [`F-025.transaction`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/26) | 双标签页合成试卷 | `NOT_TESTED` | — | 双击提交，在两个标签页重试并中断事务，核对作答和错题记录的原子性。 | 在隔离数据库中重放同一作答编号。 |
| [`F-029.backup`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/30) | 两个隔离配置 | `NOT_TESTED` | — | 导出并在新配置恢复，重复导入后核对作答、笔记、错题与专项进度。 | 用损坏与不兼容备份验证回滚，不覆盖真实记录。 |

## 专项学习与内容接口

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-034.plan`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | 从词书设定每日目标，分段学习后跨日检查欠账与进度。 | 在合成词表中推进测试时钟。调度算法未核实。 |
| [`F-034.card`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | 逐项检查释义、例句、评级、撤销、快捷键、朗读与恢复。 | 无语音设备时保留文字并标记朗读阻塞。 |
| [`F-035.select`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | 选择套卷、题号与小问，检查切换和全屏返回后的定位。 | 用多级合成题核对联动，未知重置规则单列。 |
| [`F-035.voice`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | 逐句跳转、暂停、变速、重复并离开页面。检查进度恢复和停止播放。 | 仅使用获准文本与音频，拒绝权限时检查错误提示。 |
| [`F-036.special`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/37) | 专项页面清单 | `NOT_TESTED` | — | 逐一登记新发现的专项入口、组件、输入和状态变化。 | 仅提供获准的静态说明或来源链接，明确标注未支持。 |
| [`F-037.export`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/38) | 本地只读接口 | `NOT_TESTED` | — | 分别检查 Markdown、语料清单、RSS 和只读 MCP 的授权范围、来源及拒绝路径。 | 用合成清单核验拒绝行为，未授权正文不导出。 |

## 工程与验收依赖

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-001.matrix`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/2) | 双语矩阵 | `NOT_TESTED` | — | 逐行核对证据、状态、测试入口与未决项，检查双语对应关系。 | 缺图或缺断言时保留未验收。 |
| [`F-002.source`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/3) | 固定提交的源码树 | `NOT_TESTED` | — | 按固定版本清点源码，追踪配置、路由、生命周期与构建入口。 | 逐文件记录未读范围及排除原因。 |
| [`F-003.visual`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/4) | `/` | `NOT_TESTED` | — | 按设备和主题实测参考页的布局、字体、间距和交互状态。 | 无法访问时记录阻塞，保留缺口。 |
| [`F-004.shell`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/5) | 本地合成站点 | `NOT_TESTED` | — | 构建合成应用，浏览器打开主页后验证自有标识与主题接口。 | 缺依赖时仅记录静态检查结果。 |
| [`F-005.contract`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/6) | 清单契约测试 | `NOT_TESTED` | — | 核对跨仓版本、必填字段、重复编号和坏引用。 | 以约定的合成清单测试，契约未定时暂停接入。 |
| [`F-006.import`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/7) | 隔离暂存区 | `NOT_TESTED` | — | 对暂存导入测试哈希错误、非法路径、未知组件及许可缺失。 | 隔离失败批次，验证旧版本未变。 |
| [`F-007.schema`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/8) | 文档导入样例 | `NOT_TESTED` | — | 对照导入前后的文档元信息、分类和版本，检查无效输入被拒绝。 | 未知字段保留原状并记录。 |
| [`F-008.routes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/9) | 路由构建测试 | `NOT_TESTED` | — | 构建路由表，测试中文路径、斜杠、旧别名、冲突和题目锚点。 | 冲突时阻止发布并列出受影响条目。 |
| [`F-017.occurrence`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/18) | 跨卷合成题集 | `NOT_TESTED` | — | 同题跨卷保留独立题位，迁移后检查来源范围和修订编号。 | 未确定的同题关系分开记录。 |
| [`F-038.scope`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/39) | 公私两套测试部署 | `NOT_TESTED` | — | 在合成演示与私有测试环境分别检查页面、索引、资产和导出权限。 | 未确认权限前停止公开分发。 |
| [`F-039.rollback`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/40) | 分版本暂存区 | `NOT_TESTED` | — | 从版本 A 切换至 B，再回滚至 A，核对撤权资源和个人历史。 | 用合成历史演练，禁止恢复已撤权的内容。 |
| [`F-040.release`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/41) | 候选发布环境 | `NOT_TESTED` | — | 用固定数据和环境检查路由、无障碍、性能、权限及全部操作记录。 | 未实测指标保持未知，发布阻塞。 |
| [`F-041.browser`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/42) | 合成站点与 Playwright | `NOT_TESTED` | — | 在合成站点分别运行成功、失败的点击、输入和刷新用例。 | 失败必须阻断并保留截图和追踪记录。 |
| [`F-042.captures`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/43) | 私有截图目录 | `NOT_TESTED` | — | 核对参考、修改前、修改后三组图、元信息、哈希与权限。 | 以合成页面验证流程，实际截图缺失仍阻塞。 |
| [`F-043.diff`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/44) | 固定页面样例 | `NOT_TESTED` | — | 注入已知布局和交互差异，检查差异报告与断言均能检出。 | 正文不同时单独对照外壳与组件几何。 |
| [`F-044.review`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/45) | 合成审查记录 | `NOT_TESTED` | — | 分别移除截图、断言、独立复核或成功的持续集成记录，验证均被拒绝。 | 任何未解决的差异都阻止合并。 |

## 证据保管

本表仅引用不含原站地址的证据 ID。历史 `F001-REF` 观察没有锁定图片；本轮四份 `F001-CLOUD` 稳定面板图已在私有空间保存并计算哈希，供独立人员查看。图片哈希不等于独立验收，也不补足本地修改前后截图。绝对地址、参考截图和会话证据只能在合法且限权的私有渠道使用；公开仓库不得包含原站地址、私有题面、原始图片或密钥。公开视觉基线应使用合成数据或获授权且正确脱敏的截图。

## 剩余门禁

1. 补全参考侧所有拟复刻功能的实际交互步骤、预期状态、权限、时间和视口记录。
2. 针对未确定的功能明确标记「待核实」或「拟新增」，不得虚构参考侧支持。
3. 为真正的前端变更保留逐功能的参考侧、本地修改前、本地修改后截图与功能断言；在受控私有证据空间记录需要保留的原始证据。
4. 覆盖手机、平板和桌面，明确实际设备与模拟视口；未测试不标为通过。
5. 独立 Agent 复核实现及证据后才能合并并关闭对应 Issue。

实施界面前先完成 #42 至 #45。每项操作在获准的证据空间记录相对路由、时间、浏览器、视口、配色方案、步骤、断言、差异、追踪记录和哈希。覆盖 `1920`、`1440`、`1024`、`768`、`390` 和 `360` CSS 像素宽度及四种配色方案。失败后先修复并重测，再进入下一项。回滚时整笔撤销双语文档及生成记录所在提交，再运行 `npm run check:docs`。

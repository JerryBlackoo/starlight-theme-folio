# F-001 功能基线矩阵（阶段性）

[English](learning-site-feature-matrix.en.md) | 中文

状态：`REFERENCE_PARTIAL`。本表区分历史桌面观察、公开索引线索与拟议测试。项目实现、移动端、前后截图对比和独立验收均未完成。不能作为关闭 Issue 的依据。

仓库基线：`main@c344c50cd7b2c18b60886414b2be22f6b651b6b6`。参考侧基线观察时间为 2026-12-26 00:10—00:13（UTC+8，约）；末次浏览器文档视口测量为 1363 × 936 CSS px。此前页面共用同一浏览器会话，但未分别测量。本轮未使用真实移动设备或模拟移动视口。

## 状态图例

- `OBSERVED_UI`：仅观察到界面入口和控件。
- `OBSERVED_INTERACTION`：执行了参考侧交互，并观察到已注明的预期状态；没有提交学习记录。
- `OBSERVED_DOM_NO_CAPTURE`：实际执行交互并读取可见 DOM 状态，但缺少本次截图。
- `OBSERVED_PARTIAL`：只完成部分断言，仍有明确失败或未证实的状态。
- `OBSERVED_EMPTY_FIXTURE`：仅观察空数据状态。
- `OBSERVED_INTERACTION_EMPTY_FIXTURE`：只读交互，但仅覆盖空数据状态。
- `LINK_OR_INDEX_ONLY`：仅有入口或公开网页索引证据，未实操对应功能。
- `NOT_TESTED`：本轮没有实际验证。
- 参考状态列只描述参考侧。工程行另列已有分支测试证据；范围内测试不等于功能全量实现或整体验收，未闭合依赖仍保留。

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

### 导航、搜索与空错题页复测

`F001-CLOUD-05` 为 2026-12-26 11:24—11:30（UTC+8）的私有操作记录，使用独立云浏览器，实际视口 1363 × 936 CSS px、DPR 1、灰色主题。记录共 22 条，包含截图失败、过早导航采样和定位修正，不能解释为 22 项通过。JSON 文件 SHA-256 为 `8a234a29fc0e7ae08677ab53457b12c00ed057264b8d4906ef9f85550cee4cf5`；它是操作记录指纹，不是图片指纹。

截图 API 在两次页头局部捕获时均返回 `Page.captureScreenshot timed out`，未生成可保存的图片字节，本轮新增截图为 0。当前云浏览器没有已提供的视口调整或设备模拟接口，因此未测量计划要求的标准尺寸。此工具限制不表明参考页不可访问，也不能豁免截图、移动端或 F-003 / F-042 的验收。

| 范围 | 实际观察 | 尚未证明 |
| --- | --- | --- |
| 页头与分类 | 分类、错题、搜索入口实际导航；一层分类分支在 URL 稳定后显示对应标题与路径导航 | 更深层级、全部入口焦点、去重计数；保留导航尚未完成时的失败样本 |
| 页脚与聚合页 | 点击页脚标签、归档并到达相应索引；标签链接当时为 484 个，归档含年份与无日期分组 | 标签详情、多标签过滤、文章打开、分页及返回；动态计数不作为本地固定阈值 |
| 搜索 | 中文、无匹配、清空、继续加载和分类切换均操作；清空恢复输入框焦点；10→20 项无重复且初始顺序保留 | IME 合成、真实响应倒序、移动端和历史恢复；分类空结果不能证明每个结果的归属 |
| 搜索快捷键 | 首页 `Ctrl+K` 到达搜索页 | 后续活动元素仍为 `BODY`，没有证明输入框获焦 |
| 错题与备份入口 | 当前配置的空错题页、按文章视图、空错题集、菜单和数据设置入口可见 | 未创建学习记录或导出、恢复、清理；菜单按 Esc 后即时样本仍可见，稳定性复测见下方记录 |

失败与修正记录均保留：分类导航初次采样早于 URL 变化，随后等待实际路由再断言；一个分类筛选定位器因可访问名称中缺空格而未匹配，修正前没有点击。菜单和快捷键的焦点/隐藏缺口仍开放，不能以导航成功代替。最终返回首页并保留灰色；没有导出文章正文、题面、学习记录或备份。

#### 外观与阅读设置复测：`F001-CLOUD-06`

2026-12-26，在独立云浏览器中打开实际标签页 `/tags/2027考研/`；视口 1353 × 930 CSS px，初始主题为灰色。准确步骤：点击页头右上方「外观与阅读设置（当前主题：灰色）」；展开后核对背景色、页面布局、顶部区域、表格显示、字体、字号、段落间距及答案默认显示等可见控件；点击「绿色」；观察页面背景变为浅绿色且触发器标签更新为「当前主题：绿色」；刷新页面，触发器仍显示绿色；再次展开并点击「恢复默认」，观察灰色选项恢复选中、触发器显示灰色。未操作其余控件，亦未提交或读取学习记录。

稳定截图指纹：SHA-256 `02514b89af9477890e0b8a143583ba0867825d0e0079a558092f2efb7664f5d3`（PNG，130631 bytes；设置面板与页面外观截图）。原图只留在私有证据空间。该图仅记录这次设置交互，不构成完整页面视觉基线或本地实现对照；其它控件没有实测。

#### 搜索与备份键盘复测

本轮复测 `F001-CLOUD-KBD-01` 于 2026-12-26 11:43—11:45（UTC+8）在独立云浏览器完成。浏览器实际视口为 1363 × 936 CSS px、DPR 1、灰色主题。等待分类控件就绪后，从首页按 `Ctrl+K` 到达 `/search/`，页面就绪且存在输入框，活动元素为 `BODY`。在搜索页再次按键，活动元素仍为 `BODY`。

在 Fork 的首页用 Ctrl+K 打开搜索，输入框获得焦点。在搜索页先用 Tab 离开输入框，再按 Ctrl+K，输入框重新获得焦点，原查询和地址保持。Escape 清空查询并保留输入焦点，浏览器后退回首页。测试使用自有合成资料，覆盖灰色、深色及桌面、模拟移动视口的四种组合。独立复核检查了入口及输入框的原始截图。公开参考的四种配置均进入搜索页，输入框可见，活动元素记录为 BODY。公开回执包含八份截图元数据，真机与参考原图对照仍待核验。 [#120](https://github.com/JerryBlackoo/starlight-theme-folio/pull/120) [Fork 键盘检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52445729568) [公开参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52445729679/artifacts/18113481075)

在 `/mistakes/collections` 打开备份菜单后，`aria-expanded=true` 且导出按钮可见。按 `Esc` 后等待按钮隐藏超时，触发器仍聚焦，导出按钮仍可见。再次点击触发器，菜单关闭，`aria-expanded=false`。截图调用超时，本轮图片为 0 张。阅读设置的键盘操作在按键发送前中止。复测只读当前会话界面。私有记录 SHA-256 为 `b28f6ddc5679d66714818cf13944d6046a7b26eb4f677e869de618b8de7dd23c`。

### 单标签导航复测

[历史操作回执](https://github.com/JerryBlackoo/starlight-theme-folio/pull/46#issuecomment-8082276550) 记录了 2026-12-26 10:17（UTC+8）的参考侧单标签实操。该次使用独立云端 Chrome 和 Playwright，视口为 1363 × 936 CSS px，浅色。表中数量仅适用于当时的快照。

| 截图编号 | 相对路由 | 原回执所记断言 | 截图 SHA-256 |
| --- | --- | --- | --- |
| `TAG-01` | `/tags/` | 索引显示 484 个标签，目标标签标注 630 篇。 | `fa3d8d97111698eb78b73a06dce7098c4cd998e13ef38c7535a8effb86b0c8ec` |
| `TAG-02` | `/tags/{tag}/` | 等待目标标题后，页面标注和去重文章链接数均为 630。 | `26ebb5c9694c357b72d04b9e2c8d202a1f436e7ff983675b1d56000e2713bab3` |
| `TAG-03` | `/tags/{tag}/` | 刷新后，标题、标注篇数和去重链接数一致。 | `67802fad18afd436321ec22962abe17b2e57ed1d39f9cba7d21f5eba79a6414b` |
| `TAG-04` | `/tags/` | 浏览器返回索引，仍可找到原标签和篇数。 | `e721b1053da3dd7432e5c04082f05fc09da5ca1e7d0421df4439505ffde068de` |

四份局部图由原操作者查看，图像原件留在私有证据空间。本次将回执和截图编号编入矩阵，原图独立复查、标准视口及 Fork 前后对照待完成。

Fork 合成站点在 Chromium 的四种配置中通过单标签检查。桌面视口为 1440 × 900，手机模拟视口为 390 × 844，两种视口均测试浅色和深色。每种配置覆盖索引、详情、详情刷新、打开合成文章、返回详情和返回索引。测试检查了详情计数、两条唯一文章链接、主题保持和页面横向溢出。托管运行核对了 24 张截图的路径、配色、像素尺寸和哈希。参考文章的键盘进入与返回见下文。逐图对照仍待实测。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52109874205) [合成截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52109874205/artifacts/17976328120)

文章列表另在同样的四种 Chromium 配置中验证。测试逐页浏览合成文章，核对总数、唯一链接、分页边界、第二页刷新后的顺序，以及归档页与文章列表的链接集合。托管运行核对首页、第二页刷新、末页及归档页共 16 张截图的路径、配色、尺寸和哈希。参考站翻页实测、图片对照和独立复核待办。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52112693922) [合成截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52112693922/artifacts/17977681157)

候选提交 `c58816b1173022170cef9516b88df962c0341516` 使用两篇同为 2025 年 12 月 25 日的原创合成笔记，核对同日条目顺序在文章列表、分页和归档中一致。归档按 2026 年、2025 年、未标注日期依次显示，组内计数与条目核对一致。浏览器从 2025 年分组打开文章后返回归档，顺序和计数保持一致。托管运行通过桌面和手机模拟的浅色、深色共四种配置，并核验 32 张原始视口截图。参考站的实机对照和独立复核待办。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52120467872) [本次截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52120467872/artifacts/17979614851) [先前分页截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52117931685/artifacts/17979357345)

候选提交 `206ee4068bd71cdd3a92b72285ec239c3f068cc5` 在 GitHub 托管 Chromium 中对分页按钮使用真实的 `Tab` 和 `Shift+Tab`，分别覆盖首页“Next”、中间页“Next”和“Previous”以及末页“Previous”。桌面与手机模拟的浅色、深色合计 16 对焦点前后裁剪。通过作业日志回读 32 张原始 PNG 并重新核对尺寸和 SHA-256，每对尺寸相同、摘要不同。目视复核时，四种配置的聚焦按钮均显示完整的可见边框，浅色显示深色边框，深色显示浅色边框。参考站分页键盘操作及逐图对照待实测。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52139422219) [原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52139422219/artifacts/17987796939) [原始裁剪作业](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52139422219/job/161224610589)

候选提交 `1b1b061912385b5c0f7b0b1d0a1126359da23130` 的托管作业复核了首页、中间页和末页共四种分页焦点状态。桌面视口为 1440 × 900，手机模拟视口为 390 × 844，两者各覆盖浅色和深色。从四个作业日志回读 16 张原始全视口 PNG，逐张核对尺寸、SHA-256 和候选提交。目视确认当前聚焦的分页按钮、页码与相邻控件无重叠，焦点边框完整可见。首页的上一页、末页的下一页保持禁用。参考站上的相应键盘操作与逐图对照待实测。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52144570977) [原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52144570977/artifacts/17989769387)

候选提交 `8f6674eed6c1d72aca5d48d13bb4d01ee3cf352e` 新增空集合的全视口截图复核。桌面（1440 × 900）和手机模拟视口（390 × 844）各覆盖浅色和深色。四种配置分别捕获文章列表初始空态、空归档、空标签索引，以及从标签页返回文章列表的空态。托管 Chromium 的四项测试确认文章计数为零、归档与标签索引无条目、分页前后均禁用且各页无横向溢出。回读 16 张原始 PNG 并逐张核对尺寸、SHA-256 和候选提交。目视确认空态提示清晰，返回后分页状态保持且标签入口显示轮廓。参考站的空数据行为与逐图对照待实测。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52149090897) [空态截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52149090897/artifacts/17991529066)

候选提交 `8eca8caea95fc189f2cf6786a88a567d6e8c3e44` 核对归档中的未注明日期分组。托管 Chromium 在桌面 1440 × 900 和手机模拟 390 × 844 视口分别运行浅色与深色。合成夹具有 13 篇文章，2026 年、2025 年和未注明日期组分别为 2、2、9 篇。断言核对九个链接的完整顺序，并确认组内没有日期元素。打开合成笔记后使用浏览器返回，再核对分组、链接和主题。四种配置各留四张原始全视口截图，覆盖归档首屏、滚动后的未注明日期分组、正文和返回后再次滚动至条目。16 张原图均已按候选提交、尺寸和 SHA-256 回读并目视检查。窄屏归档使用单列，正文标题正常换行，正文页站点名尾部被截短。参考站的未注明日期条目和等效返回操作仍待实测。 [托管运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52156077473) [归档原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52156077473/artifacts/17994607017)

[F-012 修复草稿 #105](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105) 在 `7b723b48f9668c34ac7605e7ad24fd7ce813024f` 修正上述正文页的窄屏站名。窄屏文字使用较小字号，可在顶栏内换行。托管 Chromium 在 320 和 390 px 下核对完整站名的文字范围，并确认站名链接指向首页。对照同一合成笔记的原图，390 px 浅色和深色均显示完整站名，四个操作入口仍可见。桌面浅色、深色各自的正文截图与基线 SHA-256 一致。参考站等效标题和断点待核。 [修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52156077473/artifacts/17994607017) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52158289484/artifacts/17994788236)

公开参考阅读页站名共 7 个字符，已在 `7d963b47177f1c482bc0978733954befa06084a5` 通过独立复核。托管 Chromium 分别在 320 × 844 和 390 × 844 的灰色、深色主题测得一行完整标题，字框位于容器和视口内，与测得的可见页眉按钮无相交。页面没有横向滚动溢出。站名 href 为同源首页。截图回执记录 PNG 尺寸、字节数和 SHA-256，参考原图未发布。较长站名的前后图来自独立合成页面。公开参考原图对照及实体设备验证待补。 [公开页观测回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52316238846/artifacts/18058458145)

站名首页链接在候选 `16b12a6c0f0217e6717881a76dacf6348691b27b` 补测实际激活。原创合成页在桌面和 320 × 844 移动视口的灰色、深色配置中，由脚本聚焦站名并按 Enter，检查首页标题，再以后退返回同一笔记。四种配置共 12 张原始视口图已通过独立复核。公开阅读页在 320 × 844 和 390 × 844 的灰色、深色也返回同一路径，深浅主题保持，仅保留截图尺寸、字节数和哈希。这轮没有检查后退后的焦点位置。公开参考原图对照和实体设备验证待补。 [托管截图与观测回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52321420407/artifacts/18061631604)

原创合成页的 1440 × 900 桌面和 320 × 844 移动视口已实测键盘顺序。灰色和深色均可 Tab 到达站名，再 Tab 离开，并用 Shift+Tab 返回。独立复核查看了四种配置的 8 张焦点前后原图。候选 `14a7f43fc70452f78463768747c7bb6cd889205f` 要求站名周围同一裁剪范围的两张 PNG 不同，并核对尺寸与哈希，四种配置均通过。公开参考在 320 × 844 和 390 × 844 的灰色、深色配置下均经两次 Tab 到达站名，记录实测的 `auto` 轮廓样式、各 1 px 的线宽与偏移，以及截图摘要。参考原图对照和真机待核。 [合成页像素检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52325186752/artifacts/18062163754) [公开参考观测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52324249708/artifacts/18062312374)

候选 `b44ed672a407e1f86b19f5942663f687476064da` 实测从正文页用两次 Tab 聚焦站名，按 Enter 进入首页，然后用浏览器后退返回原正文。返回后焦点位于 `body`，再按两次 Tab 后，站名链接获得焦点并匹配 `:focus-visible`。公开参考的 320 × 844、390 × 844 灰色与深色，以及原创合成页的 320 × 844 移动、1440 × 900 桌面灰色与深色，结果一致。公开参考保留截图尺寸和摘要。合成页保留四阶段截图和键盘回执。两个分支合并后的测试证据见验证草稿。 [托管键盘测试](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52329446809) [合成页截图和回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52329446809/artifacts/18064471454) [集成验证 #106](https://github.com/JerryBlackoo/starlight-theme-folio/pull/106)

候选 `8e12bfcb0f890bc4a7e13d6090c27d6705b97fb2` 在公开参考页的 320 × 844、390 × 844 灰色与深色配置实测顺序键盘操作。按两次 Tab 到站名，再按一次 Tab 离开，按 Shift+Tab 后站名链接重新获得焦点并匹配 `:focus-visible`。四种配置的计算样式在聚焦时报告 `auto` 轮廓，离开时报告 `none`。这批公开证据保留截图摘要。合成页的移动与桌面两种视口、灰色与深色两种主题分别保存了四个阶段的原图。 [托管键盘测试](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52336701695) [合成页截图和回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52336701695/artifacts/18066588295)

候选 `a560249b8c3721c3183ae1119325174ad90005ac` 在 1440 × 900 的公开桌面阅读页实测灰色与深色。两次 Tab 到达站名，再按 Tab 离开，Shift+Tab 恢复站名的 `:focus-visible`。离开时计算轮廓为 `none`，两次聚焦均为 `auto`。深色通过鼠标点选，公开侧证据为八条测量和截图摘要。此次深色首次聚焦与返回帧的摘要不同，焦点状态和计算轮廓一致。 [公开桌面键盘测试](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52345713653) [合成页原图与公开观测回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52345713653/artifacts/18072150864)

候选 `4fe1af5065ed91abd0060d672f9a380561056396` 复查 1440 × 900 公开桌面的标题区。灰色和深色各四个阶段均使用同一 97 × 45 裁剪范围。首次聚焦和 Shift+Tab 返回的摘要一致，聚焦前和 Tab 离开后的摘要一致，两组摘要不同。公开回执只含测量和摘要。Fork 的原创合成页有 16 张逐阶段的视口原始截图，独立复核核验全部并查看相对上一候选变化的 6 张。托管作业验证 8 张原创标题裁剪。对照结论限于焦点顺序与同一区域的可见变化，公开原图逐像素对照仍待核。 [浏览器检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52350408366) [原创截图与公开回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52350408366/artifacts/18071759013)

同一合成笔记在 `8d946dba9c6d07e6c588bc3f9f9be51e54079a50` 补拍 320 × 844 原始全视口图。托管 Chromium 从归档打开笔记，核对站名文字边界和页面横向溢出后截图。浅色和深色下，站名均完整显示为两行，右侧搜索、阅读设置、主题和菜单按钮可见。独立复核者核对 PNG 尺寸与 SHA-256 并逐张目视。390 px 的站名仍为一行，两种主题的 390 px 和桌面对应图均与上一候选逐字节一致。参考站等效顶栏和断点仍待实测。 [浏览器检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52164730131) [原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52164730131/artifacts/17997418838)

托管 Chromium 使用同一场景，从归档打开同一合成笔记，分别构建修复前的 `8eca8caea95fc189f2cf6786a88a567d6e8c3e44` 和修复后的 `635c449d7cb6d4f0534d5a0ecb0b676690f5ac75`，补齐 320 × 844 的浅色和深色前后原图。两种主题下，基线只显示站名前半段，末词 “Fixture” 被截掉。修复后站名完整换成两行，搜索、阅读设置、主题和菜单四个控件仍可见。逐张核对 PNG 尺寸和 SHA-256，前后图的路由、视口、主题和场景一致。参考站等效顶栏和断点仍待实测。 [修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52170949821/artifacts/17999604060) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52170949821/artifacts/18000127223) [浏览器检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52170949821)

在 320 × 844 的同一合成正文页，托管 Chromium 用键盘打开导航抽屉，按 `Tab` 检查焦点到达首页链接，再按 `Escape` 验证抽屉关闭、正文恢复交互和焦点回到菜单按钮。再次展开后把视口切到 800 px 并回到 320 px，断言抽屉保持关闭、正文解除 `inert`。两种主题的开关原图均完成尺寸、摘要和目视核对。参考站上的等效操作仍待实测。 [抽屉行为与修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52184688250/artifacts/18006151262)

候选 `30d3daefd3108f3f75828ee90827ddcc9a1fa8dc` 用现有主题强调色显示 2 px 的键盘焦点环。与直接父提交 `a8fb678d749c7174050fb3e72b4aa84a241689d2` 的同路由、同视口和同主题原图相比，关闭态的像素变化均限于菜单按钮外圈的区域 `x=274–311, y=5–42`。未聚焦的正文与抽屉展开图在各自主题下逐字节一致。深色和浅色关闭态均显示清晰的焦点环，正文和其他顶栏控件维持原位置。 [焦点修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52185450273/artifacts/18005867492) [导航检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52185450276)

托管 Chromium 在 320 × 844 的浅色和深色配置中，从归档打开合成正文，随后用键盘从抽屉进入另一篇合成笔记。前进和返回后，抽屉关闭且正文可交互。[固定候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/ccc44bcff272fb1e27cb91da636cf8fe64575044) 的原图显示，带有答案工具栏的正文仍完整显示两行站名。浏览器核验完整文字边界、首页链接和五个可见控件的间距与溢出。独立复核目视核对了 16 张前后原图。[历史导航与原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52206372644)

 [新标签页候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/407aba002d338b102ef5247bd893ffbbea638a6f) 用同一合成正文和视口验证 `Control` + 点击。基线 `ccc44bcff272fb1e27cb91da636cf8fe64575044` 在打开新标签页后关闭了原页抽屉。候选保留原页路由和展开状态。关闭新标签页回到原页后，按 `Escape` 关闭抽屉、解除正文的 `inert`，并把焦点还给菜单按钮。

 两种主题分别记录点击前、回到原页和按键关闭三个状态。独立复核者逐张核对 12 张前后原始 PNG 的提交、尺寸、SHA-256 和画面。文章与导航托管工作流通过。参考站相同交互及逐图对照仍待实测。[修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52211825274/artifacts/18017126077) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52211825274/artifacts/18015553856) [托管文章检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52211825274) [托管导航检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52211825332)

[触控模拟候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/4b68c9590fa11bf0853e286b442caf6adb8c08ef) 在 GitHub 托管 Chromium 的 320 × 844 浅色和深色配置中，从无日期的合成笔记开始，用三次轻点打开、关闭并重新打开抽屉。第四次轻点在同一标签页打开 “Reading sample”。四次 `pointerdown` 的类型均为 `touch`。测试核对了路由、主题、`aria-expanded`、抽屉可见性及正文的 `inert` 状态。独立复核者逐张看过两种主题的起始、展开、关闭、到达四个状态，共 8 张原始全视口 PNG。[触控模拟与检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52225422960) [原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52225422960/artifacts/18021517710)

两种主题的触控到达图各自与此前 [键盘同标签页导航到达图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52206372644/artifacts/18014885755) 逐字节一致，使用相同合成正文、主题和视口。真机触屏及参考站同场景交互、逐图对照仍待实测。

[跨浏览器触控候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/f4ba6780c4872189130e2ec67da105a3bfc20a92) 在 GitHub 托管 Ubuntu 上以 Chromium 和 WebKit 复跑同一套 320 × 844 浅色、深色合成正文。两种引擎都通过打开、关闭、重新打开抽屉和同一标签页跳转，并记录四次 `touch` 类型的按下事件。托管作业逐对核对路由、主题和视口，独立复核者查看 16 张原图并复算 SHA-256。两种引擎的到达页站名都完整显示两行，断行位置不同。WebKit 两种主题的初始图与关闭图分别逐字节一致。物理设备和参考侧等效触控仍待实测。 [托管浏览运行](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52233061330) [Chromium 原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52233061330/artifacts/18025356143) [WebKit 原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52233061330/artifacts/18023689515)

[底部关闭键回焦候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/76256c0a78ef79fcfe2f1e961730f6839d9b94ca) 与基线 `f4ba6780c4872189130e2ec67da105a3bfc20a92` 在 GitHub 托管 Chromium 的 320 × 844 浅色、深色中运行同一场景。打开合成正文的抽屉后，在底部关闭控件上按 Enter。基线关闭时菜单按钮无可见焦点，候选显示回焦描边。候选验证正文解除 `inert`、路由和配色一致及文档宽度。两种主题的前后图均核对路由、视口和当前配色。独立复核逐张检查打开与关闭状态的 8 张前后原图。 [托管浏览检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52236138849) [修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52236138849/artifacts/18025981998) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52236138849/artifacts/18026880249)

使用 GitHub 托管 Chromium 在 320 × 844 移动视口中实测[公开参考正文](https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-memory/)，参考站使用灰色主题。按 Enter 打开抽屉后，从已聚焦的底部关闭控件按 Enter 关闭，原路由保持不变。关闭后，菜单按钮没有获得焦点。上文 Fork 的合成正文在同一步恢复菜单按钮的可见焦点。参考观测记录测量值和截图哈希。逐图对照和真机触控仍待实测。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/be6eca825d9839e75c78203d82acf527bab1bcab) [托管检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52239271144) [证据工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52239271144/artifacts/18026807885)

在相同参考正文中，使用 Ctrl 点击抽屉内的[英语词汇错题入口](https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-error-log/)。新标签页返回 HTTP 200 并显示标题。返回后，原页网址保留，抽屉已经关闭，正文可交互。Fork 的浅色和深色合成夹具在返回时保留抽屉，按 Escape 后关闭并回焦菜单按钮。独立复核重组了 12 张前后原图，目视核对了返回阶段的 4 张原图。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/533befb0b231970d4742eaccf7354080b9cc7ff4) [参考浏览检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52240950367) [参考观测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52240950367/artifacts/18028052984) [合成修复前原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52240521202/artifacts/18027638212) [合成修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52240521202/artifacts/18027182988)

在 320 × 844 灰色模拟触屏中，托管 Chromium 先后轻点打开、关闭和重开导航抽屉，再轻点已核的词汇错题入口。目标在同一标签页显示预期标题，抽屉关闭，正文解除 `inert`，文档宽仍为 320 px。此次浏览会话向目标地址观察到 `other` 和 `fetch` 两种 HTTP 200 回执。工件保存五个阶段的测量和截图摘要。参考原图逐项对照与真机触控待验。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/d9ebd8ae41195e2cda32dd40a0c413c25cd3fc5c) [托管检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52260487487) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52260487487/artifacts/18034304551)

在同一 320 × 844 模拟触屏中，托管 Chromium 轻点可见的外观设置和深色选项，然后按 Escape。随后四次轻点打开、关闭、重开抽屉，并在同一标签页进入目标正文。五个阶段均保持深色。目标标题可见，抽屉关闭，正文解除 `inert`，文档宽保持 320 px。会话中目标地址的 `other` 和 `fetch` 响应均为 HTTP 200。工件保留测量值和截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/3c44d0c69c1da0395df8fa3f570237eb9c1ca0a0) [深色托管检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52261323098) [深色测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52261323098/artifacts/18036495692)

后续托管 Chromium 在 320 × 844 灰色模拟触屏中，轻点抽屉链接进入同一标签页的目标正文，接着通过浏览器历史接口后退和前进。两次均到达预期路径，并显示相应文章标题。两个历史状态的抽屉均关闭，正文不带 `inert` 属性，菜单按钮未获得焦点。七个阶段的文档宽均为 320 px，本工件保存测量和截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/9b3fc933c950e28478e5b67b0b6e5980fff59b96) [浏览器测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52270283550/artifacts/18038034988)

Fork 的合成页面也验证了这段历史导航。Chromium 和 WebKit 在 320 × 844 的灰色与深色模拟触屏下从抽屉同标签页打开文章，再用浏览器历史接口后退及前进。两个历史状态的预期标题可见，抽屉关闭，正文无 `inert` 属性。八张合成原始截图核对了尺寸与摘要，并通过独立目视复核。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/105/commits/07881a63eec96526db50a331f1b65f48e67db177) [托管截图核验](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52274434707)

[合成标签键盘候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/e3058ffa6e234e9548770d2c928e832327241de3) 在桌面 1440 × 900 和手机 390 × 844 的浅色与深色配置中运行。浏览器按 `Tab` 聚焦 `study-catalog`，按 `Enter` 打开标签详情并核对两条原始合成文章链接。按 `Shift+Tab` 聚焦返回所有标签的链接，再用 `Enter` 回到索引及复查浏览器返回路径。五个截图状态均通过视口溢出检查。

20 张全视口 PNG 均按固定提交、PNG 尺寸和 SHA-256 核对。索引的前后图显示标签焦点描边，详情图显示返回链接的描边和下划线。回到索引的原图在四种配置中分别与初始图逐字节一致。桌面详情卡片的圆角有少量抗锯齿像素变化，每通道差值最多为 2。参考侧单标签的移动键盘观察见下文。 [托管浏览检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52192115822) [原始截图制品](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52192115822/artifacts/18008861475)

GitHub 托管 Chromium 在 390 × 844 模拟手机视口中实测参考站[标签索引](https://bu.cnies.org/tags/)。Tab 将焦点移到线性代数且焦点可见，Enter 到达规范标签详情。托管记录核对了原链接的 307 和详情的独立 200 请求。索引徽标与详情的 33 条不同文章链接相符，刷新后数量相同。浏览器后退恢复 554 个标签路径，焦点未回到原标签。浅色、深色媒体偏好下，参考页实际都使用灰色主题。后文记录站内调色控件的实测。参考侧只公开测量值与截图哈希。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/4bf96f4e8e9ac6c193378f24ec27b4ee95ecd2a7) [托管检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52246641982) [参考测量及截图哈希](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52246641982/artifacts/18030088100)

另一次托管复测从标签详情的首条文章链接按 Shift+Tab，焦点到达「换个标签」且可见。按 Enter 回到索引，随后用浏览器后退重新进入标签详情。两种媒体偏好均实际使用灰色主题，索引仍有 554 个标签路径，回到详情仍有 33 条不同文章链接。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/0af63ed27420f3fb2ba2cea87198337e8c1056af) [详情返回入口检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52247658336) [参考证据](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52247658336/artifacts/18031720173)

从参考标签详情的「换个标签」入口按 Tab，焦点移到[线性代数核心公式与解题方法](https://bu.cnies.org/posts/graduate-entrance/math/2027-quick-review/06-linear-algebra/)。按 Enter 打开文章并核对可见标题，浏览器后退恢复标签详情及 33 条不同文章链接。两组采样均为 390 × 844，实际显示灰色。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/aba9ef774d984ed7355f2046f39c9cfd1904c5ab) [托管文章检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52250762442) [参考测量及摘要](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52250762442/artifacts/18032560499)

托管 Chromium 在 390 × 844 模拟手机视口通过可见的「外观与阅读设置」控件选择深色，然后按 Escape。索引、标签详情、刷新、站内返回、打开文章及浏览器后退的采样均保持深色。对照组沿用灰色，两组索引均有 554 条标签路径、标签详情均有 33 条不同文章链接。公开工件保存 22 个阶段的测量值和截图哈希。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/872553ee545eb6ce6c28594666e8cf801fe10c90) [参考深色检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52252653755) [参考测量及摘要](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52252653755/artifacts/18031599008)

390 × 844 的灰色与深色流程均从线性代数详情按 Enter 回到索引，再按 Enter 进入高等数学。连续两次浏览器后退恢复索引和线性代数。两组索引均有 554 条标签路径，线性代数有 33 条文章路径，高等数学有 47 条；两个集合无共同路径，返回后线性代数原有 33 条全部恢复。索引与高等数学详情的主内容中，探针统计的可见多选、复选、切换与搜索控件均为零。组合多个标签的筛选行为仍待验证。工件包含两种主题共 8 个新增状态的测量和截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/8162f5aac317fd297b36ab24b9de3b25abefcf73) [参考检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52256288969) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52256288969/artifacts/18032939855)

托管 Chromium 在 390 × 844 和 1440 × 900 的灰色视口中分别进入归档。页面显示 2,211 篇。2026、2025、2024、2020 四组分别声明 2,139、34、5、28 篇，组内符合条件的去重文章路径数分别与声明一致。「未标注」显示 5 篇，扫描到的符合条件文章路径为零。聚焦线性代数文章链接后按 Enter，正文标题可见。浏览器后退及刷新均恢复归档计数，焦点未回到该文章链接。两种视口共记录十个状态的测量和截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/ad591339d5cbaf2d3d678d376c899e9d040115b1) [托管核验](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52263444632) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52263444632/artifacts/18037426167)

同两种尺寸下，分别用归档页可见的外观控件选中深色。初始、链接获得可见焦点、打开正文、后退和刷新五个状态均保持深色。四个年份组的路径数仍与分组声明一致。页面总计声明 2,211 篇，本次主区扫描找到 2,206 个去重文章路径。「未标注」声明 5 篇，本次在该组扫描到零个符合条件的路径。后退和刷新恢复了归档计数，未恢复文章链接焦点。回执包含测量和截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/96bb6701ce08d4dc71dde4b2f3768cc80969e06d) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52265947022/artifacts/18037128322)

另一次实测在两种灰色视口滚动到「未标注」组，刷新后重复。两次均显示 5 篇、5 条叶列表行。每一行都关联带 `href` 且不带 `download` 的原生锚点。没有行关联显式的 `role="link"` 元素或同源 `/posts/` 锚点，也没有行包含原生按钮。两种视口各两次读取归档页均返回 HTTP 200，刷新前后各自的截图摘要相同。本次未打开组内链接，目标页能否打开仍待核。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/24358a8721d9bf817f6bfb422793517f8080af37) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52276807152/artifacts/18040903898)

托管 Chromium 在 390 × 844 和 1440 × 900 灰色视口打开文章首页。主区为分类导航，声明 2,205 篇，含 18 条不同分类路径。聚焦考研分类后按 Enter，目标标题可见，主区有 1,875 条不同文章路径，和首页该分类的声明数一致。后退及刷新恢复首页计数，链接未恢复焦点。两种视口的五个阶段中，探针在主区均未找到带可见上一页、下一页标签或 `rel` 分页属性的控件。此证据只覆盖本次页面与探针范围，实际分页和参考逐图对照待验。工件保存十个阶段的测量与截图摘要。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/bd2c126ff21e71c3a56903ddf93cc1e7b58ae4e4) [托管核验](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52264561371) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52264561371/artifacts/18038130386)

托管 Chromium 在相同两种灰色视口直接打开「计算机408」分类。展开按钮获得焦点后按 Enter，打开的分组从 0 个增至 18 个。点击收起后回到 0 个，刷新后仍为 0 个。四个阶段的页面标题均声明 105 篇，主区各有 105 条去重同源文章路径，未发现相同路径重复出现。路径统计覆盖 DOM 链接，分组状态按打开的 `details` 计数。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/59288f4a30a882f6dc82b3ff72eaae26a483d5e1) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52267586078/artifacts/18037907427)

两种灰色视口的初始、展开、收起及刷新四阶段中，位于闭合分组内容内的去重文章路径数依次为 103、0、103、103。首个直接 `summary` 内的链接不计入该分组的闭合内容，外层闭合分组仍参与判定。闭合分组内容之外且通过 Chromium 可见性检查的去重文章路径数依次为 2、105、2、2。四阶段的 DOM 均保留 105 条路径。这里记录的是分组层级与浏览器可见性检查，后续逐图对照仍待验。 [候选提交](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/a1e57e29ebcd696f8ffbfafb92fddff88de25630) [测量工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52279507599/artifacts/18044426022)

另用原创合成的分类页 `/categories/fixtures/` 检查 390 × 844 与 1440 × 900 的灰色、深色视口。两个含文章的分组初始打开，按 Enter 收起后仍保留两条 DOM 链接，两条均位于闭合组内。点击展开后，链接退出闭合组。刷新后两个组恢复打开，空分组不在分类树中展示，分类总览的卡片可进入合成分组；子分类与阅读链接均按站点的尾斜杠配置到达目标。这次检查修复了缺少尾斜杠而无法打开正文的问题。四种配置的 16 张原始截图均核对路由、尺寸、主题和摘要。合成页初次加载和刷新时为展开状态，公开参考页本轮灰色实测为收起状态。参考原图的逐项对照仍待验。 [合成候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/1a2bc928084ad8ff6c3259d0671be40801fd54cf) [浏览器工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52283044506/artifacts/18045076727)

后续候选显式配置 `categories.defaultOpen: false`。原创合成页在两种视口及两种主题的四个组合下，初次加载和刷新均为收起。按 Enter 展开时闭合组外有两条文章路径，点击收起后恢复为零。公开参考页两种灰色视口也呈现相同收展顺序。托管浏览器工件的 16 张分类截图已核对路由、尺寸、主题和摘要，分类截图缩览另经独立目视复核。参考原图的逐项对照仍待验。 [分类候选](https://github.com/JerryBlackoo/starlight-theme-folio/pull/104/commits/5ca602b5084ef5d4638157da2c59b22914374586) · [收起状态与交互截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52284002495/artifacts/18046120988)

四种视口和主题组合随后直接访问原创空分类 `/categories/fixtures/empty-sample/`。路由返回 200，标题和零文章计数可见，无正文链接或收展按钮。面包屑返回上级，父树仍隐去空分类。该阶段新增四张原始截图，经托管检查校验尺寸、主题、路由和摘要。 [空分类浏览器工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52286178431/artifacts/18046091921)

随后增加原创四级分类和一篇学习笔记。两种视口及两种主题均核对三个嵌套组初始收起，按 Enter 一次展开全部三个分组，继而打开第四级分类和正文。分类卡片显示 `1 subcategory` 与 `1 page`，父类和叶级标题旁显示 `1 page`，空类仍显示 `0 pages`。托管检查校验 36 张分类原始截图，含 12 张深层交互和 4 张卡片截图。四组缩览另经独立目视复核。同一提交的公开 408 灰色参考复测仅支持两种视口的收展顺序，涉及参考空类、深层路径和逐图对照的验收仍待完成。中文计数措辞仅核对翻译字典。 [分类浏览器工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52289071407/artifacts/18048190615)

新的原创夹具同时包含配置在 `others` 下的笔记和一篇无匹配分类的笔记。两种视口及两种主题均确认配置分类的卡片和详情页只列已归类的笔记，计数同为 `1 page`。未归类笔记仍可经自己的地址访问，返回 HTTP 200。两张含长标题的卡片可以换行展示完整标题，计数与入口仍可见。托管检查核对 48 张分类原始截图，其中 12 张记录了这次归类行为及标题，并经独立缩览对照。常规夹具构建保持未归类报错。此次没有对应的公开参考卡片或未归类页面截图。 [归类与卡片浏览器工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52292812483/artifacts/18049386984)

主题注入分类路由前会先校验完整的规范化路径。两个根分类或同一父项下的两个子分类若归一化为同一路径，配置校验会报出冲突并列明两个原路径。测试确认不同父项下的同名子分类保留各自的规范化索引路径。GitHub 托管运行通过三个分类索引回归和 17 个现有浏览器场景，原有四种配置及其归类、空类、层级和标题证据可复演。公开参考的多归属或原图对照继续按原门槛验收。 [路由校验 CI](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52294580492) · [合成浏览器工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52294580492/artifacts/18050925060)

后续托管作业还对故意冲突的 Astro 配置实测构建失败，日志明确指出 `Exam Notes` 和 `exam_notes` 均指向 `exam-notes`。同一作业使用有效的合成配置生成 49 个页面，通过 3 项 Bun 测试和 17 项浏览器测试。证据工件内含 `category-route-rejection.txt`。 [构建回归 CI](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52297273531) · [诊断和合成截图工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52297273531/artifacts/18050796828)

深色复测使用 390 × 844 和 1440 × 900 视口，通过参考站的可见外观控件切换主题，再用 Enter 展开、点击收起并刷新。两种尺寸的四个状态均保持深色，页面宽度未溢出。参考页的 105 条文章路径在各阶段保持不变，闭合组外的可见路径数为 2、105、2、2。原创合成页的两个链接对应 0、2、0、0。结构对照同时记录两侧视口、阶段和截图摘要，参考原图逐项对照仍待验证。 [深色收展对照工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52302198425/artifacts/18054130536)

原创多归属样例用 `additionalDocs` 把同一阅读页同时列在两个子分类。四种浏览器配置实测父卡显示两个子分类及一篇文章，父页展开后两组各有一个链接，两个叶级分类各列一篇并指向同一原文地址，测试从第二个叶级实际打开正文。同屏的重复标题不参与命名视图过渡。另有生成侧栏回归，核对同一文档路径在主分类和额外分类各列一次。托管作业通过 6 项分类测试和 21 项浏览器测试，并验证 16 张新增原创分类截图。公开参考的多归属和原图对照仍待核。 [原创多归属工件](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52307577604/artifacts/18054607851)

公开参考的四级路径 `/categories/graduate-entrance/408/mindmap/computer-organization/` 在 390 × 844 和 1440 × 900 的灰色视口均可直达和刷新。浏览器点击可见的唯一父级导航链接进入思维导图分类，再以后退回到组成原理。父页有 30 条不同文章路径，初次打开的分组均收起。叶级在直达、刷新和后退后均保持 8 条可见文章链接，各阶段均未横向溢出。参考回执保存尺寸、路径统计和截图哈希，原图对照仍待验证。 [公开深层分类回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52314425221/artifacts/18058846970)

候选提交 `97008002133168f0cee808fdb92e045fd15092b7` 在两个视口直接加载公开四级分类，再通过该页外观控件选中深色并截图，随后验证刷新、父级导航和后退。四个阶段均保留深色且没有横向溢出。两种视口均在叶级显示 8 条文章路径，父级有 30 条路径且分组初始收起。对应原创合成站在桌面和移动的灰色及深色配置中通过同一导航顺序，共新增 16 张原始视口截图。独立复核查看四组原创缩览。公开参考原图对照及实体设备验证待补。 [托管截图与公开观测回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52319257527/artifacts/18061250177)

候选 `e35412fb5a5f86af6fae6db9edbdf801a88927e9` 在公开 408 分类的 390 × 844 和 1440 × 900 灰色视口按 Enter 展开分组。脚本聚焦展开后可见的文章链接，再按 Enter 打开返回 HTTP 200 的规范地址。浏览器后退回到原分类，分组收起，链接未恢复焦点。两种视口的展开组数均为 0、18、0，闭合组外的可见文章路径为 2、105、2。Fork 的原创合成页在桌面、移动模拟及两种主题下均保存聚焦、打开、后退的三阶段截图。独立复核逐张查看 12 张 PNG 原图。公开侧回执只有尺寸、摘要和测量。参考原图对照仍待核。 [托管原图与公开回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52364532706/artifacts/18080495073)

[PR #107](https://github.com/JerryBlackoo/starlight-theme-folio/pull/107) 随后用真实 Tab 验证到达顺序。Fork 原创合成页从重新加载分类页开始，在两种主题中，桌面按 12 次 Tab 到达展开按钮，再按 Enter 展开并按 4 次 Tab 到达文章链接。移动模拟分别为 8 次和 4 次。公开参考从新浏览器上下文直接打开分类页。灰色主题下，390 × 844 视口分别为 7 次和 2 次，1440 × 900 视口为 11 次和 2 次。再按 Enter 打开规范地址，公开参考的别名先返回 HTTP 307，规范地址返回 HTTP 200。浏览器后退后分组收起，文章链接隐藏且未恢复焦点。独立复核校验了 12 张原创 PNG，目视核对 4 张新增聚焦原图，确认其余 8 张与之前核对的原图逐字节相同。公开侧记录尺寸、摘要和测量。参考原图对照与实机验证仍待完成。 [托管截图与测量](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52373661802/artifacts/18081329010)

[PR #108](https://github.com/JerryBlackoo/starlight-theme-folio/pull/108) 在合成站点的同一个浏览器会话中接续这条路径。进入阅读正文后，再按两次 Tab 到达站名链接。按 Tab 移出焦点，用 Shift+Tab 返回，站名完整入镜且显示 1 px 的键盘焦点轮廓。按 Enter 进入首页，第一次后退返回同一篇文章，第二次后退返回原分类。主题保留，分组收起，文章链接隐藏且未恢复焦点。四种配置的 20 张原创 PNG 通过复核，其中 8 张新增站名聚焦和首页截图逐张查看，其余 12 张与 [#107 原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52373661802/artifacts/18081329010) 逐字节一致。#108 的证据范围限于合成站点，第一次后退后的焦点位置由后续复核记录。 [托管原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52383538777/artifacts/18087845626)

[PR #109](https://github.com/JerryBlackoo/starlight-theme-folio/pull/109) 在 390 × 844 和 1440 × 900 的浏览器视口中，以灰色主题完成同一路径的公开参考对照。两种视口都从阅读正文再按两次 Tab 聚焦站名。按 Tab 移出站名，再用 Shift+Tab 返回。站名符合 `:focus-visible`，计算样式的焦点轮廓宽度为 1 px。按 Enter 到达 `/`，主内容区域 `<main>` 可见。每种视口均观测到一次同源 GET `fetch` 返回 200。第一次后退返回原文章，焦点落在页面 body。第二次后退回到原分类，灰色主题保留，分组收起，文章链接隐藏且未聚焦。四种合成站点配置的 20 张原创 PNG 与 #108 逐字节一致。公开参考保留交互指标和截图元数据。真机验证与公开参考像素对比仍待验。 [托管证据](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52392361391/artifacts/18090991091)

[PR #110](https://github.com/JerryBlackoo/starlight-theme-folio/pull/110) 从公开参考站的可见外观控件选择深色，刷新原分类后复测同一路径。390 × 844 和 1440 × 900 的两个浏览器视口各有九个阶段保持深色，涵盖站名聚焦、首页和两次后退。首次后退回到正文时焦点落在页面 body。第二次后退回到收起的分类，文章链接保持隐藏且未聚焦。四种合成配置的 20 张原创 PNG 与 #109 逐字节一致。公开参考保留交互指标和截图摘要，真机与公开参考像素对照仍待验。 [托管证据](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52401558045/artifacts/18095425398)

## 首页、导航与检索

在 JerryBlackoo 的 Fork 中，[首页修复 #111](https://github.com/JerryBlackoo/starlight-theme-folio/pull/111) 修正了说明文字与学习工具链接之间的间距。托管浏览器在 390 px 移动视口和桌面视口的浅色、深色配置下各生成一张说明截图。独立复核逐张查看原图，确认 `pages.` 后有空格，带下划线的 `Open study tools` 完整可见。四种配置均断言链接指向 `/fixtures/study-tools/`，20 张整视口原图与 #111 逐字节一致。该证据覆盖原创合成首页的说明文字。公开参考逐图对照与实体设备核验待补。 [#112 复核回执](https://github.com/JerryBlackoo/starlight-theme-folio/pull/112) [四种配置的托管原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52409261844/artifacts/18097686745)

[键盘路径 #113](https://github.com/JerryBlackoo/starlight-theme-folio/pull/113) 在同一原创合成首页复查内联学习工具链接。浅色、深色设置下，桌面按 12 次 Tab、移动视口按 8 次 Tab 聚焦链接，轮廓宽度为 1 px。Enter 打开学习工具页，后退返回首页并保留主题，焦点落在页面 `body`。独立复核逐张查看 16 张原始局部图，四种配置下的进入前和返回说明图均与 #112 对应原图逐字节一致。 [托管原图与键盘回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52416115273/artifacts/18099803925)

[公开首页实测 #114](https://github.com/JerryBlackoo/starlight-theme-folio/pull/114) 在 390 × 844 和 1440 × 900 的灰色、深色浏览器视口中，点击最近更新后，包含标题的目标区域进入视口。移动按 5 次、桌面按 9 次 Tab 可聚焦分类入口，按 Enter 后从 `/categories` 经 307 到 `/categories/`，响应 200。后退返回首页并保持主题，焦点位于页面 `body`。统计标签对应的 DOM 文本为文章 2.2k、分类 58、题目 30.6k、字数 48.5M。仍需按数据版本对账，并核查更新日期顺序。公开参考仅保留动作、尺寸和截图摘要。 [托管交互回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52421920582/artifacts/18101674987)

[归档入口 #115](https://github.com/JerryBlackoo/starlight-theme-folio/pull/115) 已合入 Fork 的集成分支。托管 Chromium 在四种归档数据状态、两种视口和两种配色共 16 个组合中，通过 Tab 聚焦归档入口，核对完整的 2 px 焦点轮廓，按 Enter 打开归档页。浏览器后退后，首页配色、计数和 `Dates unavailable` 提示保持，焦点位于 `body`。独立复核核验 16 张基线图和 64 张候选原图。公开参考的四种视口与配色组合中，实测点击最近更新区内的归档链接，经 `/archives` 的 307 跳转至返回 200 的 `/archives/`，后退恢复原片段和配色。返回后的滚动位置随配置变化。公开测量仅保留交互数据和截图摘要。参考原图对照、真机及日期排序仍待核验。 [基线截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52425475708) [候选截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52426950246) [公开交互回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52426950018/artifacts/18105715852)

[仅有分类的归档 #116](https://github.com/JerryBlackoo/starlight-theme-folio/pull/116) 已合入 Fork 集成分支。原创夹具仅登记两个分类，文档、出现次数和登记题目均为零。桌面、移动视口的两种配色中，均核对首页提示、实际计数、父子分类导航及浏览器后退。基线有两个移动视口键盘检查失败，浏览器报告归档链接进入视口的比例约为 99.26%。候选的 4 个配置均通过整个链接及 8 px 截图留边的视口检查，聚焦轮廓完整可见。独立核验 12 张基线与 16 张候选原图。移动端较高的首页局部图顶部被固定页眉遮住少量眉标，标题、提示和统计可读。公开参考未取得对应空文档状态。 [基线原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52429632664/artifacts/18106132523) [候选原图和回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52430935225/artifacts/18106043139)

[首页分类卡片 #117](https://github.com/JerryBlackoo/starlight-theme-folio/pull/117) 已合入 Fork 集成分支。公开参考在桌面 1440 × 900 和移动视口 390 × 844 的灰色、深色配置中，均实际点击首页分类导航区的考研卡片。路径先返回 307，规范地址返回 200 并显示对应标题。浏览器后退回到首页，四种配置均保留配色，脚本再次将卡片滚入视口。前后测量的分类导航区中，各配置均匹配到 18 条不同的根分类路由，子分类路由移动视口为 51 条、桌面为 50 条。这些数值来自当次 DOM 路由去重，整站分类、文章与题数仍待按数据版本核算。独立复核核对四次交互及 12 个公开 viewport 截图摘要。 [托管回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52434032319/artifacts/18109155124)

首页考研分类卡片在公开参考的 1440 × 900 和 390 × 844 视口、灰色和深色配置中，以 Tab 聚焦、下一次 Tab 离开、Shift+Tab 回到卡片，再按 Enter。两次聚焦时按 CSS 计算的轮廓边界均在视口内。规范地址返回 200 并显示对应标题，返回首页保留配色，滚动恢复未独立测量。Fork 用自有合成资料在有文章和仅分类两种状态中做了八次对应键盘回归，复核焦点全框及分类详情截图。独立复核另核对四组公开参考交互及 20 份截图摘要。其他卡片、公开原图对照、真机及其余视口和配色仍待核验。 [Fork 合并](https://github.com/JerryBlackoo/starlight-theme-folio/pull/118) [合成界面实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52437873231) [公开参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52437873200/artifacts/18110495747)

Fork 首页新增近期更新直达入口。独立云端在有资料和未配置两种状态下，分别用两个视口和灰色、深色组合实测 Tab、Shift+Tab、Enter 和返回。Enter 将焦点送到近期更新标题，页面继续显示日期不可用。与修改前的原图对照后，桌面三个入口同排并通过原有首屏活动可见性检查，移动保留两行。独立复核验看了原始焦点与目标截图。公开参考四种配置也完成同页键盘跳转，带标题的目标区进入视口。原始公开截图不进入仓库，回执保留 20 份截图的测量和摘要，更新时间顺序仍待数据确认。 [#119](https://github.com/JerryBlackoo/starlight-theme-folio/pull/119) [Fork 首页检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52442046703) [公开参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52442046720/artifacts/18112036816)

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-011.home`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/12) | `/` | `OBSERVED_PARTIAL` | IDX-01 + [#114](https://github.com/JerryBlackoo/starlight-theme-folio/pull/114) + [#115](https://github.com/JerryBlackoo/starlight-theme-folio/pull/115) + [#117](https://github.com/JerryBlackoo/starlight-theme-folio/pull/117) + [#118](https://github.com/JerryBlackoo/starlight-theme-folio/pull/118) + [#119](https://github.com/JerryBlackoo/starlight-theme-folio/pull/119) | 已核对最近更新入口的键盘跳转、分类索引键盘操作、归档入口点击与返回，以及一张首页分类卡片的指针和键盘操作。介绍、其他卡片、数据版本计数和更新日期顺序仍待核对。 | 用含重复题位的合成清单分别统计题目与出现次数。 |
| [`F-012.header`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_INTERACTION` | F001-REF-01 + IDX-01 + F001-CLOUD-03 + F001-CLOUD-05 | 此前进入 `/posts/` 后深色保持；新一轮实际点击分类、错题和搜索，等待后分别到达 `/categories/`、`/mistakes/`、`/search/`。新一轮只有 DOM 断言，未取得截图；逐入口焦点待测。 | 入口不显示时记录视口和菜单状态，单独核验目标路由。 |
| [`F-012.footer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | `/` | `OBSERVED_DOM_NO_CAPTURE` | IDX-01 + F001-CLOUD-05 | 实际从页脚点击标签与归档，分别到达 `/tags/`、`/archives/`。返回历史、手机布局及操作截图未测。 | 若布局变动，按设备记录新位置，保留此前索引记录。 |
| [`F-012.drawer`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/13) | [英语词汇记忆](https://bu.cnies.org/posts/graduate-entrance/english/vocabulary/english-vocabulary-memory/) | `OBSERVED_PARTIAL` | [键盘开关](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52239271144) · [打开新标签页](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52240950367) · [模拟触屏](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52260487487) · [深色模拟触屏](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52261323098) · [灰色触屏与历史返回](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52270283550) · [双引擎合成历史测试](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52274434707) | 已实测键盘开关、焦点差异、新标签页返回、灰色与深色模拟触屏同标签进入正文，以及灰色流程的浏览器后退和前进。 合成页面的后退和前进已覆盖 Chromium、WebKit 与两套主题。 | 真机触屏及参考侧逐图对照仍待实测。 |
| [`F-013.tree`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/14) | `/categories/`、`/categories/graduate-entrance/408/` | `OBSERVED_INTERACTION` | F001-REF-07 + IDX-02 + F001-CLOUD-05 · [408 分类展开与收起](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52267586078) / [408 链接可见性实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52279507599/artifacts/18044426022) / [合成分类截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52283044506/artifacts/18045076727) · [默认收起截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52284002495/artifacts/18046120988) · [空分类直达截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52286178431/artifacts/18046091921) · [四级分类与单数卡片截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52289071407/artifacts/18048190615) · [未归类与标题换行截图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52292812483/artifacts/18049386984) · [规范化路径校验](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52294580492) | 此前从总览进入考研目录并核对标题。后续在两种视口直接打开 408 子类，经 Enter 展开、点击收起和刷新，四阶段均有 105 条不同文章路径。 按上述四阶段，闭合组外且通过浏览器可见性检查的路径数为 2、105、2、2。 合成页已核对两个分组、空分组与正文链接。后续合成候选初次加载与刷新均收起，四种浏览器配置的交互顺序与两种灰色参考视口一致。 原创空类直达返回 200，零文章，面包屑可回上级。 原创四级分类、正文入口与单篇单分类计数已在四种浏览器配置实测。 原创未归类笔记可直接访问，且未计入真实分类。两张长标题的卡片已在四种配置显示完整。 规范化完整路径发生冲突时已验证会报错，不同父项的同名子分类可并存。 | 公开参考多归属、未归类、其余深层分支与空类直达仍待核对。其他分类分支及参考逐图对照仍待验证。 |
| [`F-014.posts`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/posts/` | `OBSERVED_INTERACTION` | F001-REF-01 + IDX-02 + F001-CLOUD-03 · [文章首页与考研分类](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52264561371) | 模拟手机、桌面均从文章分类首页按 Enter 进入考研目录。后退及刷新恢复首页计数，入口焦点未恢复。 | 源站实际分页、排序、重复项及参考逐图对照仍待验证。 |
| [`F-014.tags`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/tags/`、`/tags/{tag}/` | `OBSERVED_INTERACTION` | IDX-02 + F001-CLOUD-05 + TAG-01～04 · [移动键盘实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52246641982) · [详情返回入口检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52247658336) · [文章进入与返回](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52250762442) · [参考深色检查](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52252653755) · [两标签切换实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52256288969) | 桌面与模拟手机的单标签流程均已实测，移动键盘可聚焦、进详情并历史返回。 | 参考侧多标签筛选及逐图对照仍待实测。 |
| [`F-014.archives`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/15) | `/archives/` | `OBSERVED_INTERACTION` | F001-REF-06 + IDX-02 + F001-CLOUD-05 · [归档键盘实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52263444632) · [归档深色实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52265947022) · [未标注组实测](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52276807152/artifacts/18040903898) | 390 × 844 和 1440 × 900 均核对灰色和通过外观控件选中的深色、按年分组、Enter 打开正文、后退及刷新。后退和刷新保留归档计数，未恢复文章链接焦点。 未标注组刷新前后均为 5 行，均关联原生链接，同源 `/posts/` 目标为 0。 | 日期过滤、分页与参考逐图对照待实测。 |
| [`F-030.shortcut`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/`、`/search/` | `OBSERVED_PARTIAL` | IDX-01 + F001-CLOUD-05 + F001-CLOUD-KBD-01 + [#120](https://github.com/JerryBlackoo/starlight-theme-folio/pull/120) | 公开参考在四种配置中已记录 BODY 焦点。Fork 的输入聚焦、查询保留、Escape 清空和返回已实测。真机及参考原图对照待核。 | 若浏览器接管快捷键，保留按键失败证据，另测点击入口。 |
| [`F-030.query`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/?q={query}` | `OBSERVED_INTERACTION` | F001-REF-02 + F001-CLOUD-05 + [#121](https://github.com/JerryBlackoo/starlight-theme-folio/pull/121) + [托管参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52486281151/job/162372993520) + [托管 IME 回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52490793231/job/162388741948) + [公开 IME 回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52492882041/job/162395192869) + [Fork 响应顺序](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52495312136/job/162403802208) + [公开响应顺序回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52498218519/job/162413144258) + [等待基线原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52545970134/artifacts/18153314534) + [等待修复原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52547555481/artifacts/18155167591) | 公开参考实测中文查询、合成无匹配词和清空。清空后输入为空，URL 无查询参数，焦点为搜索框。公开参考的连续替换验证了最终状态。公开参考打开同一篇文章后，四种托管 Chromium 配置均确认后退恢复 URL 查询参数、输入值和可见结果。桌面灰色通过快捷键进入后完成，其余三种在等待指定结果超时后，经一次直接打开搜索页的重试完成。公开参考保留各阶段截图的尺寸和 SHA-256 摘要。公开参考用浏览器协议在四种托管 Chromium 配置中观察了 IME。保持预编辑 850 毫秒后，输入值和 URL 的 `q` 均为预编辑词，指定结果尚不可见。提交中文词后，输入值和 `q` 均更新，指定结果可见。公开参考的四种托管配置使用实际 Pagefind 查询，探针暂存两个结果，并先给页面交付新响应，再交付旧响应。旧响应交付前后，输入和 URL 的 `q` 均为新词，指定结果持续可见。旧响应交付 850 毫秒后，10 条不同可见结果路径与顺序仍一致。八帧回执仅保留尺寸和摘要。Fork 四种托管 Chromium 配置用浏览器协议验证了输入法预编辑。预编辑期间 URL 无 `q` 参数，合成 Pagefind 的 `search` 调用为零。组合结束后，该方法只查询了一次最终中文文本。修复前后的原创截图已留档。Fork 四种托管 Chromium 配置用原创夹具验证提交和 Escape 清空均保留已有浏览器历史状态。点击结果进入首页后，浏览器后退恢复搜索页面、查询参数、输入值和结果。提交、清空和后退后的原创截图已留档。Fork 四种托管 Chromium 配置将两个原创夹具查询的响应倒序放行。迟到的旧响应完成后，输入、URL 的 `q` 及唯一结果仍对应新查询，状态文本保持原样。独立复核逐一比对了四组原创截图，每组放行前后字节一致。Fork 的四种托管 Chromium 配置分别验证了防抖等待期间迟到的旧查询响应和旧分页按钮上的 Enter 操作。第一项中，基线新增一条迟到的旧结果，候选没有新增旧结果。第二项中，基线读取合成夹具的第 11 条结果，候选未读取，列表保持 10 条。新查询都在 220 毫秒时启动。独立复核比对 16 对前后原图，8 对等待阶段的截图体现变更，8 对完成阶段的截图逐字节相同。参考原图对照及真机待核。 | 复核真机及可获得的参考原图。 |
| [`F-030.filter`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/` | `OBSERVED_PARTIAL` | F001-REF-02 + IDX-02 + F001-CLOUD-05 + [#121](https://github.com/JerryBlackoo/starlight-theme-folio/pull/121) + [初始化原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52538666733/artifacts/18152023208) | 加载更多使实际结果项从 10 增至 20，链接唯一且原顺序保留；切换分类后观察选中与空结果，再恢复。空结果不能证明分类归属正确；手机与返回待测。 Fork 四种托管 Chromium 配置使用原创夹具和暂停的测试时钟。防抖等待期间，按 Enter 选中已聚焦的分类。基线先显示旧查询的分类结果，时钟前进后再次查询。修复后，URL 的 `q` 和结果标题立即使用新查询，时钟再前进 250 毫秒也没有重复调用，合计两次搜索。独立复核比较了四组操作前和选中后的原创截图。Fork 的四种托管 Chromium 配置并行触发同一语言的分类与搜索。基线各创建两个 Pagefind 实例，修复后各共享一个初始化中的实例。独立复核确认加载中和首屏共八组前后原图逐字节相同。参考原图对照与真机仍待核。 | 用多页合成索引核对重复和权限边界。 |
| [`F-030.pagination`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/31) | `/search/` | `OBSERVED_PARTIAL` | F001-CLOUD-05 + [#121](https://github.com/JerryBlackoo/starlight-theme-folio/pull/121) | Fork 的四种托管 Chromium 配置均复现双击后 30 条。修复后只有 20 条唯一结果，失败保留当前结果，重试到 26 条并恢复摘要。独立复核核对前、加载中、加载后三张图各四组。释放旧页时，新查询仍在等待且列表保持为空。新响应只显示 10 条新结果，四种配置均保留两阶段原创截图。键盘加载最后一页后，基线四组的焦点均落在 BODY。修复后，若按钮隐藏前仍持有焦点，首条新增结果接收焦点并显示独立描边。四种配置均从点击聚焦的输入框按 22 次 Tab 到达加载更多。Shift+Tab 返回第 20 条，Tab 回到按钮，按 Enter 后焦点到第 21 条。随后可用 Tab 到第 22 条，Shift+Tab 回第 21 条。另一组原创回归中，四种配置在替换查询末批挂起时按 `Ctrl+K` 返回搜索框。放行后结果链接从 10 增至 13，焦点仍在搜索框，输入值不变，URL 的 `q` 参数仍为同一查询。等待和完成裁图均保留搜索框描边，链接数量直接由浏览器断言核对。公开侧四种配置均分别实测一次点击和一次键盘分页，两种操作均使唯一主结果从 10 增至 20，保留原顺序。键盘实测从点击聚焦的搜索框按 77 次 Tab 到达加载更多。按 Enter 后按钮保持可见并保留焦点。另一托管运行中，四种公开配置的两条查询均经三次 Enter 从 10 条有序增至 40 条，按钮仍可见。后续运行的一组移动灰色配置从 10 增至 50，页面状态 DOM 报告总数 53，随后对结果区等待增长超时。后续四种公开配置均到达末页。移动灰色与两种桌面配置末次加载从 50 增至 53，移动深色从 70 增至 75，均达到状态 DOM 报告的总数。按钮随后不可见，焦点四组均落到 `BODY`。公开截图仅保留尺寸和摘要。 | 待对照参考原图并实测真机。 |
| [`F-031.question`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/32) | 本地合成题目索引 | `NOT_TESTED` | — | 从题目检索入口按题干、年份或公式文本搜索，核对题位锚点和多个来源。 | 只验证文本或已定义的规范化匹配，数学等价另行核验。 |

**F-030 离开搜索页时的待处理输入。** Fork 在四种托管 Chromium 配置中提交查询，输入尚未提交的内容，离开搜索页后再释放原搜索节点上的 220 毫秒回调。基线的首页 URL 和会话返回地址都被改写。修复后首页 URL 无 `q`，会话返回地址保留已提交的查询。浏览器后退恢复该查询与结果。独立复核逐组核对 12 组前后原图，其中 9 组逐字节相同，另外 3 组相差 16 至 42 个像素。 [基线原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52641992451/artifacts/18196660017) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52642808905/artifacts/18196690531)

在公开参考站，托管探针在四种配置中等待原搜索节点脱离文档，再受控放行回调。文章 URL 在释放前无 `q`，释放后出现 `q`，浏览器后退恢复已提交查询与结果。三种配置通过快捷键进入后未等到目标结果，改为直接打开搜索页并完成观察。会话返回地址未观测。制品保留 16 份截图元数据，参考原图对照待核。 [公开参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52648928125/artifacts/18199365284)

**F-030 离开搜索页时排队的语言初始化。** Fork 的单语言原创夹具挂起首次 Pagefind 初始化，排队一次合成的第二语言请求，再通过站点标题链接离开搜索页。四种配置的基线均将首页的 `lang` 从 `en` 改为 `fr`。修复后首页保留 `en`，浏览器后退复用首次初始化并恢复已提交的查询和结果。独立复核核对了 12 组全视口原图，视口为桌面 1440 × 900 和模拟手机 390 × 844，各用两种配色。10 组逐字节相同，另外两组在页头外观控件处相差 30 和 34 个像素。语言属性与实例次数由浏览器回执验证。公开多语言对应场景、参考原图对照、真机及 Fork 的实际服务验收待完成。 [基线原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52658548955/artifacts/18203371216) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52659328124/artifacts/18203691130) [集成测试](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52659328122/job/162963406961)

**F-030 显式空查询的返回。** Fork 的四种托管 Chromium 配置先提交查询，再访问带空 `q` 和额外参数的搜索页，从首页点击搜索入口返回。基线恢复旧查询及结果。修复后移除空 `q`，保留额外参数和空白输入，返回时旧结果未出现。直接打开无 `q` 的搜索页仍保留此前保存的返回地址。独立复核核对了 12 组全视口原图。8 组逐字节相同，其余 4 张都为返回页，差异集中在查询、结果和空态区域及页脚回流。 [基线原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52668689412/artifacts/18205804601) [修复后原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52669491179/artifacts/18207726179)

在公开参考的后置采样中，1440 × 900 的两种配色均从首页恢复原查询、输入和实际结果。390 × 844 的灰色配置在返回时超时，深色配置未定位到唯一的搜索入口。首次复测记录了 9 份截图元数据。后续在首页 URL 更新且旧搜索输入框不可见后确认搜索链接唯一，并在截图后重新定位。两种宽度及两种配色的四组复测均在等待结果后确认，参考端恢复原查询、输入和实际结果。该次记录有 12 份截图元数据。两种实现的返回行为差异已覆盖这四种托管 Chromium 配置。参考原图对照、真机和 Fork 实际搜索服务仍待验收。 [首次参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52674310508/artifacts/18208729083) [四组复测回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52675625255/artifacts/18208664056) [Fork 草稿](https://github.com/JerryBlackoo/starlight-theme-folio/pull/121)

**F-030 原创生成索引的多分组筛选。** Fork 的四种托管 Chromium 配置用 Tab 到达筛选摘要和选项，移动视口用 Enter 展开筛选面板。同组 Bridge 与 Harbor 的并集含 14 条唯一结果。选用 Paper 后，Bridge、Bridge 或 Harbor、Harbor 分别返回 4、7、3 条指定路径。清除筛选后恢复原查询和首批结果。独立复核了六个阶段、四种配置的 24 张原始裁图。 [Fork 原图与断言](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52744634492/artifacts/18238731350)

**F-030 公开参考的分类样本。** 四种托管配置均在经分页控件定位并核对主结果分组的同一结果区采样。基础和复位各见 10 条路径。数学「真题」单选 8 条，计算机 408「代码题」单选 4 条，两份样本不相交；双选时该区域有 0 条可见路径。界面未提供可识别的总数或明确空态，证据限于已挂载结果。独立复核了四组状态及 28 帧截图摘要。 [公开参考回执](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52746382408/artifacts/18239620667)

**F-030 中文索引与快捷键入口。** 用原创合成文档生成实际 Pagefind 索引。四种托管 Chromium 配置从 `zh-CN` 搜索页找到「岩盐校准」的两条指定结果，经键盘打开其中一条并返回，查询和两条结果均恢复。用不存在的关键词验证中文空态。首页可用夹具通过 96 项测试，独立复核 16 张原图。导航检查四种配置均验证快捷键打开搜索后输入框获得焦点。生产索引、物理输入法、真机和公开参考原图仍待核验。 [中文搜索原图](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52749566960/artifacts/18240142696) · [导航验证](https://github.com/JerryBlackoo/starlight-theme-folio/actions/runs/52749566972) · [独立复核记录](https://github.com/JerryBlackoo/starlight-theme-folio/pull/121#issuecomment-8212508009)

## 阅读、显示与打印

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-015.article`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/16) | `/posts/{article}/` | `LINK_OR_INDEX_ONLY` | F001-REF-08 | 打开长文，按目录锚点跳转，折叠侧栏后检查滚动位置与遮挡。 | 用多级标题和长标题检查桌面三栏与窄屏抽屉。 |
| [`F-016.popover`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`、`/posts/` | `OBSERVED_INTERACTION` | F001-REF-05 + F001-CLOUD-04 | 本轮点击打开设置，按 `Esc` 关闭后弹层不可见，焦点回到触发器。键盘打开与浮层互斥仍待测试。 | 在隔离浏览器中复测，保留用户设置。 |
| [`F-016.theme`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/`、`/posts/` | `OBSERVED_INTERACTION` | IDX-01 + F001-CLOUD-01～04 | 本轮逐一切换四色并查看稳定局部图；深色刷新和切页保持，最后恢复灰色。米色内部值实际为 `light`。其余逐色持久化仍待测试。 | 逐色记录缺失的状态，不用系统主题代替。 |
| [`F-016.layout`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/17) | `/posts/{article}/` | `OBSERVED_UI` | IDX-01 + F001-CLOUD-06 | 实际展开设置面板并观察到布局、顶部区域、表格三态、字体、字号、段距及答案默认状态控件；仅测试绿色切换、刷新保持与恢复默认。其他设置的改变、刷新和重置行为未测。 | 用同一篇合成长文逐项截图，未测量的默认值保持未知。 |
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
| [`F-026.empty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `OBSERVED_EMPTY_FIXTURE` | F001-REF-03 + F001-CLOUD-05 | 当前云浏览器配置实际显示 0 条错题及空态。新标签页不等于全新存储，未清空原有数据，也未验证非空链路。 | 使用空白隔离配置，保留现有历史。 |
| [`F-026.by-doc`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/docs` | `OBSERVED_INTERACTION_EMPTY_FIXTURE` | F001-REF-04 + F001-CLOUD-05 | 实际切换到 `/mistakes/docs` 与错题集，核对路由、选中态及空态。刷新、历史返回与多文章分组仍待测。 | 直接打开失败时从错题总览切换，分别记录两条路径。 |
| [`F-026.nonempty`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/27) | `/mistakes/` | `NOT_TESTED` | — | 在合成文章答错，按学科、题型和次数筛选，跳回原题并标记掌握后恢复。 | 缺少可提交环境时只查空态，非空链路保持未测。 |
| [`F-027.retry`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/28) | `/mistakes/` | `NOT_TESTED` | — | 按掌握状态创建队列，退出后恢复重做。检查每次新增作答和历史记录。 | 用空队列和合成历史覆盖边界。 |
| [`F-028.notes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/29) | `/posts/{article}/` | `NOT_TESTED` | — | 编辑笔记、收藏与标记，刷新、跨来源查看、确认删除并检查公开索引。 | 只操作可丢弃的合成记录。 |
| [`F-024.storage`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/25) | 浏览器隔离配置 | `NOT_TESTED` | — | 写入合成作答后重启浏览器，检查升级、配额不足与存储不可用。 | 在独立浏览器配置中模拟失败，不改个人资料。 |
| [`F-025.transaction`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/26) | 双标签页合成试卷 | `NOT_TESTED` | — | 双击提交，在两个标签页重试并中断事务，核对作答和错题记录的原子性。 | 在隔离数据库中重放同一作答编号。 |
| [`F-029.backup`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/30) | 两个隔离配置 | `OBSERVED_DOM_NO_CAPTURE` | F001-CLOUD-05 + F001-CLOUD-KBD-01 | 此前已观察到导出、恢复和清理入口。菜单按 `Esc` 后等待隐藏超时，单击触发器关闭通过。适用的文件操作、安全校验和视觉取证待办。 | 用损坏与不兼容备份验证回滚，不覆盖真实记录。 |

### 背词计划首次使用

`F001-CLOUD-07` 于 2026-12-26 12:55—12:58（UTC+8）在独立云浏览器完成。访问 `/posts/graduate-entrance/english/2027-words/`，灰色主题，实际视口 1363 × 936 CSS px，DPR 1。弹窗提供四种词书选择和四档目标。默认选中英语一速成及 7 天目标，数值为 60 分钟和 7 天。实际点击英语二速成及 14 天目标后，选中状态和两个数值同步变为 40 分钟、14 天。随后恢复默认选择。整个过程停在预览，未提交计划。

已查看并保留两张 1353 × 929 私有截图。对照确认词书高亮、目标高亮和数值均随选择更新。初始图 SHA-256 为 `2b9f387ddef8f03380c5780c099fde450593176326cfab55780f12f13a82dfd0`。改变选项后的图为 `fb9713758e4b8f9ea72f2cec0f27795692874028917709f04c6d7a816e0a9de8`。键盘、窄屏、深色、启动后状态、跨日调度和恢复仍待验证。

## 专项学习与内容接口

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-034.plan`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `OBSERVED_PARTIAL` | IDX-03 + F001-CLOUD-07 | 实测切换词书和时长预设，界面随选择更新。未启动计划，保存、分段进度、跨日欠账及调度未核实。 | 用合成词表单测预设联动，再推进测试时钟验证持久化及跨日；保留原记录。 |
| [`F-034.card`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/35) | `/posts/graduate-entrance/english/2027-words/` | `LINK_OR_INDEX_ONLY` | IDX-03 | 逐项检查释义、例句、评级、撤销、快捷键、朗读与恢复。 | 无语音设备时保留文字并标记朗读阻塞。 |
| [`F-035.select`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | 选择套卷、题号与小问，检查切换和全屏返回后的定位。 | 用多级合成题核对联动，未知重置规则单列。 |
| [`F-035.voice`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/36) | `/posts/graduate-entrance/politics/2027-xiao4/daibei/` | `LINK_OR_INDEX_ONLY` | IDX-04 | 逐句跳转、暂停、变速、重复并离开页面。检查进度恢复和停止播放。 | 仅使用获准文本与音频，拒绝权限时检查错误提示。 |
| [`F-036.special`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/37) | 专项页面清单 | `NOT_TESTED` | — | 逐一登记新发现的专项入口、组件、输入和状态变化。 | 仅提供获准的静态说明或来源链接，明确标注未支持。 |
| [`F-037.export`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/38) | 本地只读接口 | `NOT_TESTED` | — | 分别检查 Markdown、语料清单、RSS 和只读 MCP 的授权范围、来源及拒绝路径。 | 用合成清单核验拒绝行为，未授权正文不导出。 |

## 工程与验收依赖

| 功能与任务 | 路由或拟议测试环境 | 参考状态 | 证据 | 观察或待执行检查 | 后备方案 |
| --- | --- | --- | --- | --- | --- |
| [`F-001.matrix`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/2) | 双语矩阵 | `NOT_TESTED` | — | 逐行核对证据、状态、测试入口与未决项，检查双语对应关系。 | 缺图或缺断言时保留未验收。 |
| [`F-002.source`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/3) | 固定提交的源码树 | `NOT_TESTED` | [PR #49](https://github.com/JerryBlackoo/starlight-theme-folio/pull/49) | 工程证据已登记固定基线的 468 文件、345 完整阅读与逐文件排除原因，双语映射及文档修正通过范围内检查。参考列不代表源码工作状态；F-001 依赖和 F-002 整体验收仍未完成。 | 逐文件记录未读范围及排除原因。 |
| [`F-003.visual`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/4) | `/` | `NOT_TESTED` | F001-CLOUD-01～05 | 仅有此前 1363 × 936 视口的四张设置面板局部图；新一轮截图 API 两次超时、没有新增图片。标准视口、页面全貌与完整视觉基线仍缺失。 | 无法访问时记录阻塞，保留缺口。 |
| [`F-004.shell`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/5) | 本地合成站点 | `NOT_TESTED` | [PR #47](https://github.com/JerryBlackoo/starlight-theme-folio/pull/47) + [PR #48](https://github.com/JerryBlackoo/starlight-theme-folio/pull/48) | 最小合成应用已构建，四份应用输入在浏览器门禁分支保持原字节并实际接受测试。证据限定在这些 PR 的固定版本；F-004 依赖、完整壳与整体验收仍待完成。 | 缺依赖时仅记录静态检查结果。 |
| [`F-005.contract`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/6) | 清单契约测试 | `NOT_TESTED` | — | 核对跨仓版本、必填字段、重复编号和坏引用。 | 以约定的合成清单测试，契约未定时暂停接入。 |
| [`F-006.import`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/7) | 隔离暂存区 | `NOT_TESTED` | — | 对暂存导入测试哈希错误、非法路径、未知组件及许可缺失。 | 隔离失败批次，验证旧版本未变。 |
| [`F-007.schema`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/8) | 文档导入样例 | `NOT_TESTED` | — | 对照导入前后的文档元信息、分类和版本，检查无效输入被拒绝。 | 未知字段保留原状并记录。 |
| [`F-008.routes`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/9) | 路由构建测试 | `NOT_TESTED` | — | 构建路由表，测试中文路径、斜杠、旧别名、冲突和题目锚点。 | 冲突时阻止发布并列出受影响条目。 |
| [`F-017.occurrence`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/18) | 跨卷合成题集 | `NOT_TESTED` | — | 同题跨卷保留独立题位，迁移后检查来源范围和修订编号。 | 未确定的同题关系分开记录。 |
| [`F-038.scope`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/39) | 公私两套测试部署 | `NOT_TESTED` | — | 在合成演示与私有测试环境分别检查页面、索引、资产和导出权限。 | 未确认权限前停止公开分发。 |
| [`F-039.rollback`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/40) | 分版本暂存区 | `NOT_TESTED` | — | 从版本 A 切换至 B，再回滚至 A，核对撤权资源和个人历史。 | 用合成历史演练，禁止恢复已撤权的内容。 |
| [`F-040.release`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/41) | 候选发布环境 | `NOT_TESTED` | — | 用固定数据和环境检查路由、无障碍、性能、权限及全部操作记录。 | 未实测指标保持未知，发布阻塞。 |
| [`F-041.browser`](https://github.com/JerryBlackoo/starlight-theme-folio/issues/42) | 合成站点与 Playwright | `NOT_TESTED` | [PR #48](https://github.com/JerryBlackoo/starlight-theme-folio/pull/48) | 固定版本已在独立 CI 完成 8 项真实浏览器测试、4 项校验器回归，并保留 28 张原始规范截图与 9 份 trace，代码及制品经过限定范围独立复核。参考侧和前置依赖未因此验收，Issue 保持开放。 | 失败必须阻断并保留截图和追踪记录。 |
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

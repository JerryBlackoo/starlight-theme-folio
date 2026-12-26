# 首页公开目录数据

[English](learning-site-home-data.en.md)

## 范围与依赖

`F-011` 的数据基础位于 `src/lib/learning-home-data.ts`。已有 `F-005` 校验器已经提供全局行数；本模块补足多级分类汇总、同题多次出现的去重、未分类贡献、没有登记题目时的口径，以及两份独立校验快照之间的公开目录差异。它不生成首页、分类卡片或学习入口，也不创建路由、索引、时间戳或内容权限。

独立输入复用 `validateArchiveExchange` 的完整原始字节、pin、字段、权利、引用与区间校验。当前存储入口直接调用 `F-006` 的 `readCurrentArchive`，沿用其 Linux 私有存储、描述符定位、无符号链接读取、不可变版本及再次校验规则。调用方不能把自制目录对象当成权限证明。

## 两个入口

`buildHomepageData` 接受完整字节 Map 和独立可信 pin，返回 `source: "validated-input"`。它只预览给定快照，不激活数据，也不证明该快照是当前存储版本。

```js
import {
  buildHomepageData,
  readCurrentHomepageData,
} from "../../src/lib/learning-home-data.ts";

const preview = buildHomepageData(files, trustedPin, {
  compareFrom: { files: previousFiles, pin: previousTrustedPin },
});
const current = await readCurrentHomepageData({
  storeDirectory: "/srv/folio-private-store",
  maxAggregationWork: 100_000,
});
```

`readCurrentHomepageData` 只读取已经存在的存储，返回 `source: "observed-current"`。结果绑定本次读取并重新验证的不可变版本；另一写者随后切换 current 不会使已返回结果变成新版本。需要新观察时再次调用，不能把旧对象视为持续实时数据。可选比较输入和工作量配置在首次异步等待前完成校验和快照化。

合法空存储返回 `status: "no-active-archive"`，`snapshot`、`totals` 和 `categories` 为 `null`。这与已激活、确实包含零条记录的数据包不同：后者返回 `status: "available"` 与零计数。不存在、损坏或不符合 `F-006` 规则的存储会报错，不降级成空首页。

## 统计分母

所有计数只描述已验证公开包登记的记录。它们不是原站总量、个人已学进度或正文中全部题目的数量。

| 字段 | 分母与含义 |
| --- | --- |
| `totals.documents` | 包内不同文档 ID 的数量，包含获准公开的仅目录、受阻和待核实记录 |
| `totals.categories` | 已登记分类节点数，保留空分类 |
| `totals.occurrences` | 已登记出现位置 ID 的数量，同题多次出现分别计数 |
| `totals.uniqueQuestions` | 已登记问题 ID 的数量，同题跨文档或分类只计一次 |
| `documentsWithoutOccurrences` | 没有登记出现位置的文档数，不等于已证明正文没有题目 |
| `fulltextIneligibleDocuments` | 当前目录投影未授予全文索引资格的文档数，不是抓取失败数 |
| `unregisteredQuestionTotal` | 始终为 `null`，不推测尚未登记的题量 |

每个汇总保留排序后的 `documentIds`、`occurrenceIds` 和 `questionIds`，使计数能追溯到贡献记录。`deliveryCounts` 保留全部五个交付状态及零值；无标题记录通过 `untitledDocumentIds` 标识，不生成虚构标题。分类标签仍是需要按文本处理的公开元数据，不能当成 HTML。

## 分类去重

`direct` 只计算文档显式登记的分类归属；`subtree` 计算该节点及后代的并集。分类关系来自已经通过 `F-005` 引用与环检查的 ID，不根据标题、URL 或路径猜测。

一份文档同时属于父节点和子节点，或同一父节点下的多个子类时，在该父节点的 `subtree` 中只出现一次。同一个问题有多个出现位置，或出现在多个文档中时，问题 ID 去重而出现位置 ID 不合并。跨不同根分类的合法多归属继续保留，因此不能把根卡片数字相加当成全局总数。

`unclassified` 单独保存没有分类归属的文档及其贡献，不丢弃零题文档或元数据记录。所有分类输出为平面节点，保留 `parentId`、`childCategoryIds` 和 `rootCategoryIds`；深层父链通过迭代遍历处理，不递归展开成嵌套对象。

## 时间缺失与快照比较

交换契约 `0.1.0` 没有文档更新时间。因此 `recentUpdates` 明确返回 `status: "unavailable"`、`reason: "no-timestamps-in-exchange-v0.1.0"`，`items` 和 `sortOrder` 为 `null`。数据集版本即使看起来像日期，也不转成时间或近期排序。UI 后续需要显示真实的不可用状态。

可选 `compareFrom` 必须提供另一份完整公开包及其独立可信 pin。`comparison` 明确标记 `scope: "public-document-metadata"` 和 `chronologicalOrder: "not-inferred"`，只比较调用方给定的两份目录。分类 ID 与资产 ID 列表按集合语义比较，单纯换行顺序或列表顺序不会制造文档改动。

结果返回仍在当前包里的新增文档 ID、发生变化的当前文档 ID 与字段名，以及总量差值。已删除文档仅返回数量，不再次输出其 ID、旧标题或旧来源 URL；历史撤回策略仍属于 `F-039`。比较不返回旧值，也不检查正文差异。正文变化但公开目录字段相同时，目录改动列表可以为空；这不证明正文未变，也不能冒充近期更新记录。

## 工作量与错误

聚合默认最多消耗 `1_000_000` 个工作单位，调用方可通过 `maxAggregationWork` 收紧，不能扩大。分类初始化、出现位置索引、分类父链访问、文档和出现位置的汇总尝试，以及比较字段和列表成员都会计入预算。`aggregationWork` 记录实际消耗与本次上限；它是可复核的操作预算，不是耗时或内存保证。

原 `F-005` 的包大小、行数、JSON 深度与区间工作量限制保持不变。合法但过于密集的分类归属仍可能被本模块的额外预算拒绝，不能据此放宽上游契约。未知配置、无效上限和超额聚合分别产生仅含错误代码的 `HomepageDataError`；原包与存储错误保留原校验器的错误类别。不输出提交的正文、路径或 URL 作为错误解释。

输出由模块持有并递归冻结。输入字节后续变动不会修改已返回的统计，异步读取期间修改比较包或工作量选项也不会替换已校验的快照。两个入口都不访问来源 URL；当前存储入口不写 current、历史或激活记录。

## 验证与适用页面

公开测试复用仓库已有的原创合成包构造器，新增多根分类、父子重复归属、同题跨文档出现、未分类、空节点、未知题量、无时间字段、独立比较 pin、工作量边界和深层父链案例。实际文件系统测试通过 `F-006` 激活包后读取当前统计，验证空存储与空包区别、切换后的新观察、当前字节保持不变，以及篡改目录后拒绝返回统计。

```sh
node --test tests/archive-*.test.* tests/learning-home-data.test.ts
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit \
  --target ES2022 --module ESNext --moduleResolution bundler \
  --allowImportingTsExtensions --allowJs --strict --skipLibCheck --types node \
  src/lib/learning-home-data.ts tests/learning-home-data.test.ts
bun run format:check
bun run lint
bun run check
bun run check:docs
bun run build
```

显式 TypeScript 检查覆盖根 `tsconfig.json` 尚未收录的应用模块和专项测试，原有 Astro 与仓库检查继续运行。既有 `archive-import.yml` 工作流扩展到本数据模块，保留原导入回归与失败管道控制；适用页面继续复用固定 `F-041` 浏览器测试、截图与 trace 机制。

这是数据工作包，页面仍是已有原创合成站点。适用页面通过不能证明首页统计已实际显示、学习入口已经可达、真实资料已导入，或参考站已经等价。首页 UI、参考截图、`F-044`、父 PR 和实际账号审批继续独立验收，不据本模块关闭 `F-011`。

## 回滚

撤回本数据模块、专项测试、对应工作流扩展和文档入口即可，保留 `F-006` 原有入口与验证流程。模块没有部署、激活、更新 current 或删除资料的副作用。对存储版本的历史回滚仍须沿用独立的恢复与授权流程，不能用数据投影替代。
